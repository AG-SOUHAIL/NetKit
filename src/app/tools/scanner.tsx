import { useColors } from "@/constants/colors";
import { checkHost, Device, guessType, service } from "@/lib/scanner";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Network from "expo-network";
import { Href, router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Found = Device & { isNew: boolean };
type Saved = { myIp: string; time: string; devices: Found[]; gone: string[] };

const RISKS: Record<number, string> = {
  23: "Telnet sends passwords without encryption.",
  5555: "Android debugging is open to the network.",
};
const FILTERS = ["All", "New", "Open ports"];

function iconFor(label: string): keyof typeof Ionicons.glyphMap {
  if (label.startsWith("This phone") || label.startsWith("Apple")) return "phone-portrait-outline";
  if (label.startsWith("Router")) return "wifi-outline";
  if (label.startsWith("Printer")) return "print-outline";
  if (label.startsWith("Computer")) return "laptop-outline";
  if (label.startsWith("Server")) return "server-outline";
  return "hardware-chip-outline";
}

export default function Scanner() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<Saved>({ myIp: "", time: "", devices: [], gone: [] });
  const [names, setNames] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("All");
  const [percent, setPercent] = useState(0);
  const [message, setMessage] = useState("");
  const [scanning, setScanning] = useState(false);
  const run = useRef(0); // changing it cancels the current scan

  // Show the last results again
  useEffect(() => {
    AsyncStorage.getItem("lastResults").then((v) => {
      if (v && run.current === 0) setData(JSON.parse(v));
    });
    return () => void run.current++;
  }, []);

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem("deviceNames").then((v) => setNames(v ? JSON.parse(v) : {}));
    }, [])
  );

  const scan = async () => {
    const id = ++run.current;
    setScanning(true);
    setMessage("");
    setPercent(0);
    try {
      const state = await Network.getNetworkStateAsync();
      if (state.type !== Network.NetworkStateType.WIFI) {
        setMessage("Connect to Wi-Fi first.");
      } else {
        const myIp = await Network.getIpAddressAsync();
        const base = myIp.split(".").slice(0, 3).join("."); // assumes a /24
        const stored = await AsyncStorage.getItem(`lastScan:${base}`);
        const before: string[] | null = stored ? JSON.parse(stored) : null;
        const devices: Found[] = [];
        setData({ myIp, time: "", devices: [], gone: [] });

        const gateway = await checkHost(`${base}.1`); // before the burst
        if (id !== run.current) return; // stopped

        for (let start = 1; start <= 254; start += 10) {
          const ips = Array.from({ length: Math.min(10, 255 - start) }, (_, i) => `${base}.${start + i}`);
          const results = await Promise.all(
            ips.map(async (a) =>
              a === `${base}.1`
                ? gateway ?? { ip: a, ports: [] } // keep the router listed
                : (await checkHost(a)) ?? (a === myIp ? { ip: a, ports: [] } : null)
            )
          );
          if (id !== run.current) return; // stopped
          for (const d of results) {
            if (d) devices.push({ ...d, isNew: before !== null && !before.includes(d.ip) });
          }
          setData({ myIp, time: "", devices: [...devices], gone: [] });
          setPercent(Math.round(((start + ips.length - 1) / 254) * 100));
        }

        const now = devices.map((d) => d.ip);
        const done = { myIp, time: new Date().toLocaleString(), devices, gone: (before ?? []).filter((ip) => !now.includes(ip)) };
        setData(done);
        await AsyncStorage.setItem(`lastScan:${base}`, JSON.stringify(now));
        await AsyncStorage.setItem("lastResults", JSON.stringify(done));
      }
    } catch {
      setMessage("The scan failed.");
    }
    setScanning(false);
  };

  const stop = () => {
    run.current++;
    setScanning(false);
    setMessage("Scan stopped, results are partial.");
  };

  const warn = () =>
    Alert.alert("Before you scan", "Only scan networks you own or have permission to test.", [
      { text: "Cancel", style: "cancel" },
      { text: "I have permission", onPress: scan },
    ]);

  const label = (d: Device) =>
    names[d.ip] || (d.ip === data.myIp ? "This phone" : d.ip.endsWith(".1") ? "Router (likely)" : guessType(d));
  // The icon follows the detected type, even after renaming
  const kind = (d: Device) =>
    d.ip === data.myIp ? "This phone" : d.ip.endsWith(".1") ? "Router" : guessType(d);

  const shown = data.devices.filter((d) =>
    filter === "New" ? d.isNew : filter === "Open ports" ? d.ports.length > 0 : true
  );
  const stats = [
    ["Devices", data.devices.length],
    ["New", data.devices.filter((d) => d.isNew).length],
    ["Risks", data.devices.filter((d) => d.ports.some((p) => RISKS[p])).length],
  ];

  const exportList = () =>
    Share.share({
      message: data.devices.map((d) => `${d.ip} ${label(d)}: ${d.ports.map(service).join(", ") || "no open port found"}`).join("\n"),
    });

  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}>
      <Stack.Screen
        options={{
          title: "Network scanner",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/scanner-help" as Href)} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={card}>
        <Text style={{ color: c.muted }}>
          {data.myIp ? `Network ${data.myIp.split(".").slice(0, 3).join(".")}.0/24` : "Your Wi-Fi network"}
        </Text>
        <View style={styles.stats}>
          {stats.map(([name, value]) => (
            <View key={name} style={{ alignItems: "center", flex: 1 }}>
              <Text style={{ color: c.text, fontSize: 30, fontWeight: "800" }}>{value}</Text>
              <Text style={{ color: c.muted }}>{name}</Text>
            </View>
          ))}
        </View>
        {scanning && (
          <View style={[styles.track, { backgroundColor: c.line }]}>
            <View style={[styles.track, { backgroundColor: c.accent, width: `${percent}%` }]} />
          </View>
        )}
        <Text style={{ color: c.muted }}>
          {scanning ? `Scanning… ${percent}%` : message || (data.time ? `Last scan: ${data.time}` : "Not scanned yet")}
        </Text>
        <Pressable onPress={scanning ? stop : warn} style={[styles.button, { backgroundColor: c.accent }]}>
          <Text style={{ color: c.bg, fontWeight: "700" }}>{scanning ? "Stop" : "Scan my network"}</Text>
        </Pressable>
      </View>

      {data.devices.length > 0 && (
        <View style={styles.wrap}>
          {FILTERS.map((name) => (
            <Pressable key={name} onPress={() => setFilter(name)} style={[styles.chip, { backgroundColor: filter === name ? c.accent : c.card }]}>
              <Text style={{ color: filter === name ? c.bg : c.text }}>{name}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {shown.map((d) => (
        <Pressable
          key={d.ip}
          onPress={() => router.push({ pathname: "/tools/device", params: { ip: d.ip } } as unknown as Href)}
          style={({ pressed }) => [card, styles.device, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Ionicons name={iconFor(kind(d))} size={28} color={c.accent} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: c.text, fontSize: 16, fontWeight: "700" }}>{label(d)}</Text>
            <Text style={{ color: c.muted }}>{d.ip}{d.isNew ? "  •  New" : ""}</Text>
            <View style={styles.wrap}>
              {d.ports.map((p) => (
                <Text key={p} style={[styles.port, { color: RISKS[p] ? "#EF4444" : c.text, borderColor: RISKS[p] ? "#EF4444" : c.line }]}>
                  {service(p)}
                </Text>
              ))}
            </View>
            {d.ports.filter((p) => RISKS[p]).map((p) => (
              <Text key={p} style={{ color: "#EF4444", fontSize: 12 }}>{RISKS[p]}</Text>
            ))}
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.muted} />
        </Pressable>
      ))}

      {data.devices.length > 0 && !shown.length && <Text style={{ color: c.muted }}>No device matches this filter.</Text>}

      {data.gone.length > 0 && (
        <Text style={{ color: c.muted }}>Not seen since the previous scan: {data.gone.join(", ")}</Text>
      )}

      {!scanning && data.devices.length > 0 && (
        <Pressable onPress={exportList} style={styles.button}>
          <Text style={{ color: c.accent, fontWeight: "700" }}>Export results</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  card: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 12 },
  stats: { flexDirection: "row" },
  track: { height: 8, borderRadius: 4 },
  button: { padding: 14, borderRadius: 12, alignItems: "center" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  device: { flexDirection: "row", alignItems: "center" },
  port: { fontSize: 12, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, borderWidth: 1 },
});
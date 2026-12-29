import { useColors } from "@/constants/colors";
import { checkHost, Device, guessType, service } from "@/lib/scanner";
import { calculateSubnet } from "@/lib/subnet";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Network from "expo-network";
import { Href, router, Stack, useFocusEffect } from "expo-router";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Alert, Animated, Easing, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSetting } from "../../../hooks/useSetting";
import { gateway as findGateway } from "../../../modules/net-ping";

type Found = Device & { isNew: boolean };
type Saved = { myIp: string; time: string; devices: Found[]; gone: string[]; range?: string; router?: string };
type Report = { id: number; site: string; date: string; count: number; text: string };

const toNumber = (ip: string) => ip.split(".").reduce((t, p) => t * 256 + Number(p), 0);
const toIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");

const RED = "#EF4444";
const SIZE = 190; // radar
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

// Slides and fades its content in
function Appear({ delay = 0, children }: { delay?: number; children: ReactNode }) {
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(anim, { toValue: 1, delay, useNativeDriver: true }).start();
  }, [anim, delay]);
  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [60, 0] });
  return <Animated.View style={{ opacity: anim, transform: [{ translateX }] }}>{children}</Animated.View>;
}

// A number that counts up to its value
function Count({ value, color }: { value: number; color: string }) {
  const [anim] = useState(() => new Animated.Value(0));
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const listener = anim.addListener(({ value }) => setShown(Math.round(value)));
    Animated.timing(anim, { toValue: value, duration: 500, useNativeDriver: false }).start();
    return () => anim.removeListener(listener);
  }, [anim, value]);
  return <Text style={{ color, fontSize: 30, fontWeight: "800" }}>{shown}</Text>;
}

// A dot that pops up on the radar
function Blip({ x, y, color }: { x: number; y: number; color: string }) {
  const [scale] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver: true }).start();
  }, [scale]);
  return <Animated.View style={[styles.blip, { left: x - 5, top: y - 5, backgroundColor: color, transform: [{ scale }] }]} />;
}

function Radar({ active, devices }: { active: boolean; devices: Found[] }) {
  const c = useColors();
  const [spin] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!active) return;
    spin.setValue(0);
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 2000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [active, spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

  return (
    <View style={styles.radar}>
      {[1, 0.66, 0.33].map((share) => (
        <View
          key={share}
          style={{
            position: "absolute", width: SIZE * share, height: SIZE * share, borderRadius: SIZE / 2,
            left: (SIZE * (1 - share)) / 2, top: (SIZE * (1 - share)) / 2, borderWidth: 1, borderColor: c.line,
          }}
        />
      ))}

      {/* The sweep: a main line with a fading tail */}
      {active && (
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate }] }]}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <View key={i} style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${-i * 7}deg` }] }]}>
              <View style={[styles.sweep, { backgroundColor: c.accent, opacity: 1 - i * 0.17 }]} />
            </View>
          ))}
        </Animated.View>
      )}

      {/* The position only spreads the dots, it isn't a real location */}
      {devices.slice(0, 60).map((d) => {
        const last = Number(d.ip.split(".")[3]);
        const angle = (last * 137.5 * Math.PI) / 180;
        const radius = 26 + ((last * 23) % 60);
        return (
          <Blip
            key={d.ip}
            x={SIZE / 2 + radius * Math.cos(angle)}
            y={SIZE / 2 + radius * Math.sin(angle)}
            color={d.ports.some((p) => RISKS[p]) ? RED : d.isNew ? "#F59E0B" : "#22C55E"}
          />
        );
      })}

      <View style={[styles.center, { backgroundColor: c.accent }]}>
        <Ionicons name="wifi" size={18} color={c.bg} />
      </View>
    </View>
  );
}

export default function Scanner() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<Saved>({ myIp: "", time: "", devices: [], gone: [] });
  const [names, setNames] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("All");
  const [range, setRange] = useState("");
  const [routerIp, setRouterIp] = useState("");
  const [options, setOptions] = useState(false);
  const [percent, setPercent] = useState(0);
  const [message, setMessage] = useState("");
  const [scanning, setScanning] = useState(false);
  const [reports, setReports] = useSetting<Report[]>("siteReports", []);
  const [site, setSite] = useState("");
  const [savedTime, setSavedTime] = useState("");
  const [progress] = useState(() => new Animated.Value(0));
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

  useEffect(() => {
    Animated.timing(progress, { toValue: percent, duration: 500, useNativeDriver: false }).start();
  }, [percent, progress]);

  const scan = async () => {
    const id = ++run.current;
    setScanning(true);
    setMessage("");
    setPercent(0);
    setSavedTime("");
    try {
      const state = await Network.getNetworkStateAsync();
      const myIp = await Network.getIpAddressAsync();
      const [address, prefix = "24"] = (range.trim() || `${myIp}/24`).split("/");
      const net = calculateSubnet(address, prefix);

      if (state.type !== Network.NetworkStateType.WIFI) {
        setMessage("Connect to Wi-Fi first.");
      } else if (!net || Number(prefix) < 22) {
        setMessage("Use a range like 192.168.1.0/24 (/22 to /32).");
      } else {
        const name = `${net.network}/${prefix}`;
        const first = toNumber(net.firstHost);
        const all = Array.from({ length: toNumber(net.lastHost) - first + 1 }, (_, i) => toIp(first + i));
        const detected = await findGateway();
        const gatewayIp = routerIp.trim() || (detected && all.includes(detected) ? detected : net.firstHost);
        const stored = await AsyncStorage.getItem(`lastScan:${name}`);
        const before: string[] | null = stored ? JSON.parse(stored) : null;
        const devices: Found[] = [];
        const base = { myIp, range: name, router: gatewayIp };
        setData({ ...base, time: "", devices: [], gone: [] });

        const gateway = all.includes(gatewayIp) ? await checkHost(gatewayIp, true) : null; // before the burst
        if (id !== run.current) return; // stopped

        for (let start = 0; start < all.length; start += 10) {
          const results = await Promise.all(
            all.slice(start, start + 10).map(async (a) =>
              a === gatewayIp
                ? gateway ?? { ip: a, ports: [] } // keep the router listed
                : (await checkHost(a)) ?? (a === myIp ? { ip: a, ports: [] } : null)
            )
          );
          if (id !== run.current) return; // stopped
          for (const d of results) {
            if (d) devices.push({ ...d, isNew: before !== null && !before.includes(d.ip) });
          }
          setData({ ...base, time: "", devices: [...devices], gone: [] });
          setPercent(Math.round((Math.min(start + 10, all.length) / all.length) * 100));
        }

        const now = devices.map((d) => d.ip);
        const done = { ...base, time: new Date().toLocaleString(), devices, gone: (before ?? []).filter((ip) => !now.includes(ip)) };
        setData(done);
        await AsyncStorage.setItem(`lastScan:${name}`, JSON.stringify(now));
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
    names[d.ip] || (d.ip === data.myIp ? "This phone" : d.ip === data.router ? "Router (likely)" : guessType(d));
  // The icon follows the detected type, even after renaming
  const kind = (d: Device) =>
    d.ip === data.myIp ? "This phone" : d.ip === data.router ? "Router" : guessType(d);

  const shown = data.devices.filter((d) =>
    filter === "New" ? d.isNew : filter === "Open ports" ? d.ports.length > 0 : true
  );
  const risks = data.devices.filter((d) => d.ports.some((p) => RISKS[p])).length;
  const stats: [string, number, string][] = [
    ["Devices", data.devices.length, c.text],
    ["New", data.devices.filter((d) => d.isNew).length, c.text],
    ["Risks", risks, risks ? RED : c.text],
  ];

  const saveReport = () => {
    const title = site.trim() || "Unnamed site";
    const date = data.time || new Date().toLocaleString();
    const text = [
      `NetKit site report: ${title}`,
      `Date: ${date}`,
      `Network: ${data.range ?? "Unknown"}`,
      `Router: ${data.router ?? "Unknown"}`,
      `Devices: ${data.devices.length}`,
      ...(data.time ? [] : ["Partial scan"]),
      "",
      ...data.devices.map((d) => `${d.ip}  ${label(d)}: ${d.ports.map(service).join(", ") || "no open port found"}`),
    ].join("\n");
    setReports([{ id: Date.now(), site: title, date, count: data.devices.length, text }, ...reports].slice(0, 20));
    setSavedTime(data.time || "partial");
  };

  const remove = (report: Report) =>
    Alert.alert("Delete report?", `${report.site}, ${report.date}`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => setReports(reports.filter((r) => r.id !== report.id)) },
    ]);

  const saved = savedTime !== "" && savedTime === (data.time || "partial");
  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];
  const input = [styles.input, { color: c.text, backgroundColor: c.bg, borderColor: c.line }];
  const width = progress.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] });

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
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
        <Radar key={data.range} active={scanning} devices={data.devices} />
        <Text style={{ color: c.text, textAlign: "center", fontWeight: "700" }}>{data.range ?? "Your Wi-Fi network"}</Text>
        <Text style={{ color: c.muted, textAlign: "center" }}>
          {scanning ? `Scanning… ${percent}%` : message || (data.time ? `Last scan: ${data.time}` : "Not scanned yet")}
        </Text>
        {scanning && (
          <View style={[styles.track, { backgroundColor: c.line }]}>
            <Animated.View style={[styles.track, { backgroundColor: c.accent, width }]} />
          </View>
        )}
        <View style={styles.stats}>
          {stats.map(([name, value, color]) => (
            <View key={name} style={{ alignItems: "center", flex: 1 }}>
              <Count value={value} color={color} />
              <Text style={{ color: c.muted }}>{name}</Text>
            </View>
          ))}
        </View>
        <Pressable
          onPress={scanning ? stop : warn}
          style={({ pressed }) => [styles.button, { backgroundColor: scanning ? RED : c.accent, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
        >
          <Text style={{ color: scanning ? "#FFFFFF" : c.bg, fontWeight: "700" }}>{scanning ? "Stop" : "Scan"}</Text>
        </Pressable>

        <Pressable onPress={() => setOptions(!options)} style={styles.toggle} hitSlop={8}>
          <Text style={{ color: c.accent }}>Scan options</Text>
          <Ionicons name={options ? "chevron-up" : "chevron-down"} size={16} color={c.accent} />
        </Pressable>
        {options && (
          <Appear>
            <View style={{ gap: 8 }}>
              <TextInput value={range} onChangeText={setRange} editable={!scanning} placeholder="Range, e.g. 192.168.1.0/24 (empty = yours)" placeholderTextColor={c.muted} keyboardType="numbers-and-punctuation" autoCorrect={false} style={input} />
              <TextInput value={routerIp} onChangeText={setRouterIp} editable={!scanning} placeholder="Router IP (empty = detect)" placeholderTextColor={c.muted} keyboardType="numbers-and-punctuation" autoCorrect={false} style={input} />
            </View>
          </Appear>
        )}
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

      {shown.map((d, i) => {
        const risky = d.ports.some((p) => RISKS[p]);
        return (
          <Appear key={`${filter}-${d.ip}`} delay={scanning ? 0 : Math.min(i, 8) * 60}>
            <Pressable
              onPress={() => router.push({ pathname: "/tools/device", params: { ip: d.ip } } as unknown as Href)}
              style={({ pressed }) => [card, styles.device, { borderLeftWidth: 4, borderLeftColor: risky ? RED : c.accent, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
            >
              <View style={[styles.iconBox, { borderColor: c.line }]}>
                <Ionicons name={iconFor(kind(d))} size={24} color={risky ? RED : c.accent} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: c.text, fontSize: 16, fontWeight: "700" }}>{label(d)}</Text>
                <Text style={{ color: c.muted }}>{d.ip}{d.isNew ? "  •  New" : ""}</Text>
                {d.ports.length > 0 && (
                  <View style={styles.wrap}>
                    {d.ports.map((p) => (
                      <Text key={p} style={[styles.port, { color: RISKS[p] ? RED : c.text, borderColor: RISKS[p] ? RED : c.line }]}>
                        {service(p)}
                      </Text>
                    ))}
                  </View>
                )}
                {d.ports.filter((p) => RISKS[p]).map((p) => (
                  <Text key={p} style={{ color: RED, fontSize: 12 }}>{RISKS[p]}</Text>
                ))}
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.muted} />
            </Pressable>
          </Appear>
        );
      })}

      {data.devices.length > 0 && !shown.length && <Text style={{ color: c.muted }}>No device matches this filter.</Text>}

      {data.gone.length > 0 && (
        <Text style={{ color: c.muted }}>Not seen since the previous scan: {data.gone.join(", ")}</Text>
      )}

      {!scanning && data.devices.length > 0 && (
        <View style={card}>
          <Text style={[styles.title, { color: c.text }]}>Site report</Text>
          <TextInput value={site} onChangeText={(t) => { setSite(t); setSavedTime(""); }} placeholder="Site name, e.g. Lab 2" placeholderTextColor={c.muted} style={input} />
          <Pressable onPress={saveReport} disabled={saved} style={[styles.button, styles.outline, { borderColor: c.accent, opacity: saved ? 0.5 : 1 }]}>
            <Text style={{ color: c.accent, fontWeight: "700" }}>{saved ? "Report saved ✓" : "Save report"}</Text>
          </Pressable>
        </View>
      )}

      {reports.length > 0 && (
        <View style={card}>
          <Text style={[styles.title, { color: c.text }]}>Saved reports ({reports.length})</Text>
          {reports.map((r) => (
            <Appear key={r.id}>
              <View style={[styles.report, { borderTopColor: c.line }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontWeight: "700" }}>{r.site}</Text>
                  <Text style={{ color: c.muted, fontSize: 12 }}>{r.date} · {r.count} devices</Text>
                </View>
                <Pressable onPress={() => Share.share({ message: r.text }).catch(() => {})} hitSlop={8} accessibilityLabel="Share report">
                  <Ionicons name="share-outline" size={22} color={c.accent} />
                </Pressable>
                <Pressable onPress={() => remove(r)} hitSlop={8} accessibilityLabel="Delete report">
                  <Ionicons name="trash-outline" size={22} color={RED} />
                </Pressable>
              </View>
            </Appear>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  card: { padding: 14, borderRadius: 6, borderWidth: 1, gap: 12 },
  title: { fontSize: 16, fontWeight: "700" },
  input: { padding: 10, borderRadius: 6, borderWidth: 1 },
  stats: { flexDirection: "row" },
  track: { height: 8, borderRadius: 4 },
  button: { padding: 14, borderRadius: 6, alignItems: "center" },
  outline: { borderWidth: 1 },
  toggle: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 4 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
  device: { flexDirection: "row", alignItems: "center" },
  iconBox: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  port: { fontSize: 12, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, borderWidth: 1 },
  report: { flexDirection: "row", alignItems: "center", gap: 16, borderTopWidth: 1, paddingTop: 10 },
  radar: { width: SIZE, height: SIZE, alignSelf: "center" },
  sweep: { position: "absolute", left: SIZE / 2 - 1, top: 0, width: 2, height: SIZE / 2 },
  blip: { position: "absolute", width: 10, height: 10, borderRadius: 5 },
  center: { position: "absolute", left: SIZE / 2 - 16, top: SIZE / 2 - 16, width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
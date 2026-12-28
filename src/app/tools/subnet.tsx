import CopyRow, { mono } from "@/components/CopyRow";
import ShareButton from "@/components/ShareButton";
import { useColors } from "@/constants/colors";
import { calculateSubnet } from "@/lib/subnet";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function addressType(ip: string) {
  const [a, b] = ip.split(".").map(Number);
  if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return "Private";
  if (a === 127) return "Loopback";
  if (a === 169 && b === 254) return "Link-local (no DHCP)";
  if (a === 100 && b >= 64 && b <= 127) return "Carrier-grade NAT";
  if (a >= 224 && a <= 239) return "Multicast";
  if (a === 0 || a >= 240) return "Reserved";
  return "Public";
}

const toBits = (ip: string) => ip.trim().split(".").map((p) => Number(p).toString(2).padStart(8, "0")).join("");

export default function Subnet() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [ip, setIp] = useState("192.168.1.130");
  const [prefix, setPrefix] = useState("26");
  const [other, setOther] = useState("");
  const result = calculateSubnet(ip, prefix);
  const p = Number(prefix);

  const input = [styles.input, { color: c.text, backgroundColor: c.bg, borderColor: c.line }];
  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];

  // Accept "192.168.1.130/26" pasted into the address field
  const changeIp = (text: string) => {
    const [address, length] = text.replace(/,/g, ".").split("/");
    setIp(address);
    if (length !== undefined) setPrefix(length.slice(0, 2));
  };

  const step = (by: number) => setPrefix(String(Math.min(32, Math.max(0, p + by))));

  const rows = result && [
    ["Subnet mask", result.mask],
    ["Wildcard mask", result.wildcard],
    ["Network address", result.network],
    ["Broadcast address", result.broadcast],
    ["First host", result.firstHost],
    ["Last host", result.lastHost],
  ];

  const check = result && other.trim() ? calculateSubnet(other, prefix) : null;
  const inside = check !== null && check.network === result?.network;

  // Network bits are colored, host bits are grey
  const binary = (label: string, value: string) => {
    const bits = toBits(value);
    return (
      <View>
        <Text style={{ color: c.muted }}>{label}</Text>
        <Text style={[styles.bits, { color: c.muted }]} numberOfLines={1} adjustsFontSizeToFit>
          {[0, 8, 16, 24].map((start) => (
            <Text key={start}>
              {start > 0 ? "." : ""}
              <Text style={{ color: c.accent }}>{bits.slice(start, Math.max(start, Math.min(p, start + 8)))}</Text>
              {bits.slice(Math.max(start, Math.min(p, start + 8)), start + 8)}
            </Text>
          ))}
        </Text>
      </View>
    );
  };

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{
          title: "Subnet calculator",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/subnet-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={card}>
        <Text style={{ color: c.muted }}>IP address</Text>
        <TextInput style={input} value={ip} onChangeText={changeIp} keyboardType="decimal-pad" />
        <Text style={{ color: c.muted }}>Prefix length</Text>
        <View style={styles.row}>
          <Pressable onPress={() => step(-1)} style={[styles.step, { borderColor: c.line }]} accessibilityLabel="Shorter prefix">
            <Ionicons name="remove" size={22} color={c.accent} />
          </Pressable>
          <TextInput style={[input, styles.prefix]} value={prefix} onChangeText={setPrefix} keyboardType="number-pad" maxLength={2} />
          <Pressable onPress={() => step(1)} style={[styles.step, { borderColor: c.line }]} accessibilityLabel="Longer prefix">
            <Ionicons name="add" size={22} color={c.accent} />
          </Pressable>
        </View>
      </View>

      {result && rows ? (
        <>
          <View style={[card, { alignItems: "center" }]}>
            <Text style={[styles.cidr, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit>
              {result.network}/{p}
            </Text>
            <Text style={{ color: c.text, fontSize: 16 }}>{result.hosts.toLocaleString()} usable hosts</Text>
            <Text style={{ color: c.accent, fontWeight: "700" }}>{addressType(ip.trim())}</Text>
          </View>

          <View style={card}>
            <Text style={[styles.title, { color: c.text }]}>Details</Text>
            <View>
              {rows.map(([label, value]) => (
                <CopyRow key={label} label={label} value={value} />
              ))}
            </View>
          </View>

          <View style={card}>
            <Text style={[styles.title, { color: c.text }]}>Binary</Text>
            {binary("Address", ip)}
            {binary("Mask", result.mask)}
          </View>

          <View style={card}>
            <Text style={[styles.title, { color: c.text }]}>Is another IP in this subnet?</Text>
            <TextInput
              style={input}
              value={other}
              onChangeText={(t) => setOther(t.replace(/,/g, "."))}
              placeholder="e.g. 192.168.1.200"
              placeholderTextColor={c.muted}
              keyboardType="decimal-pad"
            />
            {other.trim() !== "" && (
              <View style={styles.row}>
                {check && (
                  <Ionicons name={inside ? "checkmark-circle" : "close-circle"} size={22} color={inside ? "#22C55E" : "#EF4444"} />
                )}
                <Text style={{ color: c.text, flex: 1 }}>
                  {!check ? "Enter a complete IP address." : inside ? "Yes, it's in this subnet." : `No, it belongs to ${check.network}/${p}.`}
                </Text>
              </View>
            )}
          </View>

          <ShareButton
            message={[`Subnet ${ip}/${p}`, ...rows.map(([label, value]) => `${label}: ${value}`), `Usable hosts: ${result.hosts}`].join("\n")}
          />
        </>
      ) : (
        <Text style={{ color: c.muted }}>Enter a valid IP address and a prefix from 0 to 32.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  card: { padding: 14, borderRadius: 6, borderWidth: 1, gap: 10 },
  title: { fontSize: 16, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: { padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 16, fontFamily: mono },
  step: { padding: 12, borderRadius: 6, borderWidth: 1 },
  prefix: { flex: 1, textAlign: "center" },
  cidr: { fontSize: 28, fontFamily: mono },
  bits: { fontSize: 14, fontFamily: mono },
});
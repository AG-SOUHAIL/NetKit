import CopyRow, { mono } from "@/components/CopyRow";
import ShareButton from "@/components/ShareButton";
import { useColors } from "@/constants/colors";
import { ciscoConfig, planVlsm } from "@/lib/vlsm";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const COLORS = ["#3B82F6", "#22C55E", "#F59E0B", "#A855F7", "#EF4444", "#14B8A6"];

export default function Vlsm() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [ip, setIp] = useState("192.168.1.0");
  const [prefix, setPrefix] = useState("24");
  const [rows, setRows] = useState([
    { id: 1, name: "Sales", hosts: "50" },
    { id: 2, name: "IT", hosts: "20" },
    { id: 3, name: "Admin", hosts: "10" },
  ]);
  const [open, setOpen] = useState("");
  const [port, setPort] = useState("GigabitEthernet0/0");
  const [copied, setCopied] = useState("");

  // Turn the rows into the text the planner reads
  const text = rows
    .filter((r) => r.hosts.trim())
    .map((r) => {
      const name = r.name.replace(/[,;]/g, " ").trim();
      return `${/^[\d\s]+$/.test(name) ? `Net${name}` : name} ${r.hosts.trim()}`;
    })
    .join(",");
  const plan = planVlsm(ip, prefix, text);
  const config = "error" in plan ? "" : ciscoConfig(plan.subnets, port.trim() || "GigabitEthernet0/0");
  const total = 2 ** (32 - Number(prefix));

  const update = (id: number, change: { name?: string; hosts?: string }) =>
    setRows(rows.map((r) => (r.id === id ? { ...r, ...change } : r)));

  const input = [styles.input, { color: c.text, backgroundColor: c.bg, borderColor: c.line }];
  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{
          title: "VLSM planner",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/vlsm-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={card}>
        <Text style={[styles.title, { color: c.text }]}>Base network</Text>
        <View style={styles.row}>
          <TextInput style={[input, { flex: 1 }]} value={ip} onChangeText={(t) => setIp(t.replace(/,/g, "."))} keyboardType="decimal-pad" />
          <Text style={{ color: c.muted, fontSize: 20 }}>/</Text>
          <TextInput style={[input, styles.small]} value={prefix} onChangeText={setPrefix} keyboardType="number-pad" maxLength={2} />
        </View>
      </View>

      <View style={card}>
        <Text style={[styles.title, { color: c.text }]}>Subnets</Text>
        {rows.map((r) => (
          <View key={r.id} style={styles.row}>
            <TextInput style={[input, { flex: 1 }]} value={r.name} onChangeText={(name) => update(r.id, { name })} placeholder="Name" placeholderTextColor={c.muted} />
            <TextInput style={[input, styles.hosts]} value={r.hosts} onChangeText={(hosts) => update(r.id, { hosts: hosts.replace(/\D/g, "") })} placeholder="Hosts" placeholderTextColor={c.muted} keyboardType="number-pad" />
            <Pressable onPress={() => setRows(rows.filter((x) => x.id !== r.id))} hitSlop={8} accessibilityLabel="Remove subnet">
              <Ionicons name="close-circle-outline" size={24} color={c.muted} />
            </Pressable>
          </View>
        ))}
        <Pressable onPress={() => setRows([...rows, { id: Date.now(), name: "", hosts: "" }])} style={styles.add}>
          <Ionicons name="add" size={20} color={c.accent} />
          <Text style={{ color: c.accent, fontWeight: "700" }}>Add subnet</Text>
        </Pressable>
      </View>

      {"error" in plan ? (
        <Text style={{ color: c.muted }}>{plan.error}</Text>
      ) : (
        <>
          <View style={card}>
            <View style={styles.between}>
              <Text style={[styles.title, { color: c.text }]}>Address space</Text>
              <Text style={{ color: c.muted }}>{plan.free} free of {total}</Text>
            </View>
            <View style={[styles.bar, { backgroundColor: c.line }]}>
              {plan.subnets.map((s, i) => (
                <View key={s.network} style={{ width: `${(2 ** (32 - s.prefix) / total) * 100}%`, backgroundColor: COLORS[i % COLORS.length] }} />
              ))}
            </View>
          </View>

          {plan.subnets.map((s, i) => (
            <View key={s.network} style={[card, { borderLeftWidth: 4, borderLeftColor: COLORS[i % COLORS.length] }]}>
              <Pressable onPress={() => setOpen(open === s.network ? "" : s.network)} style={{ gap: 4 }}>
                <View style={styles.between}>
                  <Text style={[styles.title, { color: c.text, flex: 1 }]}>{s.name}</Text>
                  <Text style={{ color: c.muted }}>VLAN {s.vlan}</Text>
                  <Ionicons name={open === s.network ? "chevron-up" : "chevron-down"} size={18} color={c.muted} />
                </View>
                <Text style={[styles.cidr, { color: c.text }]}>{s.network}/{s.prefix}</Text>
                <Text style={{ color: c.muted }}>{s.need} needed, {s.hosts} available</Text>
              </Pressable>
              {open === s.network && (
                <View>
                  <CopyRow label="Mask" value={s.mask} />
                  <CopyRow label="Gateway" value={s.firstHost} />
                  <CopyRow label="Last host" value={s.lastHost} />
                  <CopyRow label="Broadcast" value={s.broadcast} />
                </View>
              )}
            </View>
          ))}

          <View style={card}>
            <Text style={[styles.title, { color: c.text }]}>Cisco config</Text>
            <Text style={{ color: c.muted }}>Router interface</Text>
            <TextInput style={input} value={port} onChangeText={setPort} autoCapitalize="none" autoCorrect={false} />
            <Pressable
              onPress={() => Clipboard.setStringAsync(config).then(() => setCopied(config))}
              style={[styles.button, { borderColor: c.accent }]}
            >
              <Text style={{ color: c.accent, fontWeight: "700" }}>{copied === config ? "Config copied" : "Copy Cisco config"}</Text>
            </Pressable>
          </View>

          <ShareButton
            message={plan.subnets
              .map((s) => `${s.name} (VLAN ${s.vlan}): ${s.network}/${s.prefix}, ${s.need} hosts\nMask: ${s.mask}\nRange: ${s.firstHost} - ${s.lastHost}\nBroadcast: ${s.broadcast}`)
              .join("\n\n")}
          />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  card: { padding: 14, borderRadius: 6, borderWidth: 1, gap: 10 },
  title: { fontSize: 16, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  input: { padding: 10, borderRadius: 6, borderWidth: 1, fontSize: 16, fontFamily: mono },
  small: { width: 60, textAlign: "center" },
  hosts: { width: 80, textAlign: "center" },
  add: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 },
  bar: { height: 12, borderRadius: 6, flexDirection: "row", overflow: "hidden" },
  cidr: { fontSize: 20, fontFamily: mono },
  button: { padding: 14, borderRadius: 6, borderWidth: 1, alignItems: "center" },
});
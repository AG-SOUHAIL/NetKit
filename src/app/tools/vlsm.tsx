import CopyRow, { mono } from "@/components/CopyRow";
import ShareButton from "@/components/ShareButton";
import { useColors } from "@/constants/colors";
import { planVlsm } from "@/lib/vlsm";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Vlsm() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [ip, setIp] = useState("192.168.1.0");
  const [prefix, setPrefix] = useState("24");
  const [hosts, setHosts] = useState("50, 20, 10");
  const plan = planVlsm(ip, prefix, hosts);
  const input = [styles.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }];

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

      <View style={styles.inputs}>
        <View style={{ flex: 3 }}>
          <Text style={{ color: c.muted }}>Network address</Text>
          <TextInput style={input} value={ip} onChangeText={(t) => setIp(t.replace(/,/g, "."))} keyboardType="decimal-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.muted }}>Prefix /</Text>
          <TextInput style={input} value={prefix} onChangeText={setPrefix} keyboardType="number-pad" maxLength={2} />
        </View>
      </View>

      <View>
        <Text style={{ color: c.muted }}>Hosts per subnet (separated by commas or spaces)</Text>
        <TextInput style={input} value={hosts} onChangeText={setHosts} />
      </View>

      {"error" in plan ? (
        <Text style={{ color: c.muted }}>{plan.error}</Text>
      ) : (
        <>
          <Text style={{ color: c.muted }}>Base network {plan.network}, {plan.free} addresses left</Text>
          {plan.subnets.map((s) => (
            <View key={s.network} style={[styles.block, { borderTopColor: c.accent }]}>
              <Text style={{ color: c.muted, paddingTop: 10 }}>{s.need} hosts needed, {s.hosts} available</Text>
              <CopyRow label="Network" value={`${s.network}/${s.prefix}`} />
              <CopyRow label="Mask" value={s.mask} />
              <CopyRow label="First host" value={s.firstHost} />
              <CopyRow label="Last host" value={s.lastHost} />
              <CopyRow label="Broadcast" value={s.broadcast} />
            </View>
          ))}
          <ShareButton
            message={plan.subnets
              .map((s) => `${s.network}/${s.prefix} (${s.need} hosts)\nMask: ${s.mask}\nRange: ${s.firstHost} - ${s.lastHost}\nBroadcast: ${s.broadcast}`)
              .join("\n\n")}
          />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16 },
  inputs: { flexDirection: "row", gap: 12 },
  input: { marginTop: 6, padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 16, fontFamily: mono },
  block: { borderTopWidth: 2 },
});
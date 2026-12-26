import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { calculateSubnet } from "../../lib/subnet";

const mono = Platform.select({ ios: "Menlo", default: "monospace" });

export default function Subnet() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [ip, setIp] = useState("192.168.1.130");
  const [prefix, setPrefix] = useState("26");
  const result = calculateSubnet(ip, prefix);

  const rows = result && [
    ["Subnet mask", result.mask],
    ["Wildcard mask", result.wildcard],
    ["Network address", result.network],
    ["Broadcast address", result.broadcast],
    ["First host", result.firstHost],
    ["Last host", result.lastHost],
    ["Usable hosts", String(result.hosts)],
  ];

  const inputStyle = [styles.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }];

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
            <Pressable
              onPress={() => router.push("/tools/subnet-help")}
              hitSlop={10}
              accessibilityLabel="How it works"
            >
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={styles.inputs}>
        <View style={{ flex: 3 }}>
          <Text style={{ color: c.muted }}>IP address</Text>
          <TextInput
            style={inputStyle}
            value={ip}
            onChangeText={(text) => setIp(text.replace(/,/g, "."))} // some keyboards give commas
            keyboardType="decimal-pad"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.muted }}>Prefix /</Text>
          <TextInput style={inputStyle} value={prefix} onChangeText={setPrefix} keyboardType="number-pad" maxLength={2} />
        </View>
      </View>

      {rows ? (
        <View style={[styles.results, { borderTopColor: c.line }]}>
          {rows.map(([label, value]) => (
            <View key={label} style={[styles.row, { borderBottomColor: c.line }]}>
              <Text style={{ color: c.muted }}>{label}</Text>
              <Text selectable style={[styles.value, { color: c.text }]}>{value}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={{ color: c.muted }}>Enter a valid IP address and a prefix from 0 to 32.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 24 },
  inputs: { flexDirection: "row", gap: 12 },
  input: { marginTop: 6, padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 16, fontFamily: mono },
  results: { borderTopWidth: 1 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  value: { fontFamily: mono, fontSize: 15, flexShrink: 1, textAlign: "right" },
});
import CopyRow, { mono } from "@/components/CopyRow";
import ShareButton from "@/components/ShareButton";
import { useColors } from "@/constants/colors";
import { calculateSubnet } from "@/lib/subnet";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Subnet() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [ip, setIp] = useState("192.168.1.130");
  const [prefix, setPrefix] = useState("26");
  const result = calculateSubnet(ip, prefix);
  const input = [styles.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }];

  const rows = result && [
    ["Subnet mask", result.mask],
    ["Wildcard mask", result.wildcard],
    ["Network address", result.network],
    ["Broadcast address", result.broadcast],
    ["First host", result.firstHost],
    ["Last host", result.lastHost],
    ["Usable hosts", String(result.hosts)],
  ];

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

      <View style={styles.inputs}>
        <View style={{ flex: 3 }}>
          <Text style={{ color: c.muted }}>IP address</Text>
          <TextInput style={input} value={ip} onChangeText={(t) => setIp(t.replace(/,/g, "."))} keyboardType="decimal-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.muted }}>Prefix /</Text>
          <TextInput style={input} value={prefix} onChangeText={setPrefix} keyboardType="number-pad" maxLength={2} />
        </View>
      </View>

      {rows ? (
        <>
          <View style={{ borderTopWidth: 1, borderTopColor: c.line }}>
            {rows.map(([label, value]) => (
              <CopyRow key={label} label={label} value={value} />
            ))}
          </View>
          <ShareButton
            message={[`Subnet ${ip}/${prefix}`, ...rows.map(([label, value]) => `${label}: ${value}`)].join("\n")}
          />
        </>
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
});
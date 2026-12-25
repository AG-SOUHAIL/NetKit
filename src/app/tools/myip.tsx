import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router, Stack } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type IpInfo = {
  success: boolean;
  ip: string;
  type: string;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  flag?: { emoji: string };
  connection?: { isp: string; org: string; asn: number };
  timezone?: { id: string };
};

export default function MyIp() {
  const c = useColors();
  const [info, setInfo] = useState<IpInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setCopied(false);
    try {
      const response = await fetch("https://ipwho.is/");
      const data: IpInfo = await response.json();
      setInfo(data.success ? data : null);
    } catch {
      setInfo(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const copy = async () => {
    if (!info) return;
    await Clipboard.setStringAsync(info.ip);
    setCopied(true);
  };

  const openMap = () => {
    if (!info) return;
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${info.latitude},${info.longitude}`);
  };

  const rows = info && [
    ["City", info.city],
    ["Region", info.region],
    ["Country", `${info.flag?.emoji ?? ""} ${info.country}`],
    ["Provider", info.connection?.isp],
    ["Organization", info.connection?.org],
    ["ASN", info.connection ? `AS${info.connection.asn}` : ""],
    ["Time zone", info.timezone?.id],
  ];

  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page}>
      <Stack.Screen
        options={{
          title: "My public IP",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/myip-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      {loading ? (
        <ActivityIndicator size="large" color={c.accent} />
      ) : !info ? (
        <Text style={{ color: c.muted }}>Couldn’t get your IP. Check your connection and try again.</Text>
      ) : (
        <>
          <Pressable onPress={copy} style={[card, { alignItems: "center", paddingVertical: 20 }]}>
            <Text style={{ color: c.muted }}>{info.type} address</Text>
            <Text style={[styles.ip, { color: c.text }]} adjustsFontSizeToFit numberOfLines={1}>{info.ip}</Text>
            <Text style={{ color: c.accent }}>{copied ? "Copied" : "Tap to copy"}</Text>
          </Pressable>

          <View style={card}>
            {rows!.map(([label, value]) => (
              <View key={label} style={styles.row}>
                <Text style={{ color: c.muted }}>{label}</Text>
                <Text selectable style={[styles.value, { color: c.text }]}>{value || "Unknown"}</Text>
              </View>
            ))}
          </View>

          <Pressable onPress={openMap} style={[styles.button, { backgroundColor: c.accent }]}>
            <Text style={{ color: c.bg, fontWeight: "700" }}>Open approximate location</Text>
          </Pressable>
        </>
      )}

      {!loading && (
        <Pressable onPress={load} style={styles.button}>
          <Text style={{ color: c.accent, fontWeight: "700" }}>Refresh</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14 },
  card: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 10 },
  ip: { fontSize: 30, fontWeight: "800" },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  value: { flex: 1, textAlign: "right", fontWeight: "600" },
  button: { padding: 14, borderRadius: 12, alignItems: "center" },
});
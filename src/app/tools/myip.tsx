import CopyRow, { mono } from "@/components/CopyRow";
import ShareButton from "@/components/ShareButton";
import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { Href, router, Stack } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Animated, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
  const insets = useSafeAreaInsets();
  const [info, setInfo] = useState<IpInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [anim] = useState(() => new Animated.Value(0));

  const load = useCallback(async () => {
    setLoading(true);
    setCopied(false);
    anim.setValue(0);
    try {
      const response = await fetch("https://ipwho.is/");
      const data: IpInfo = await response.json();
      setInfo(data.success ? data : null);
    } catch {
      setInfo(null);
    }
    setLoading(false);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true }).start();
  }, [anim]);

  useEffect(() => {
    load();
  }, [load]);

  const rows: [string, string | undefined][] = info
    ? [
        ["City", info.city],
        ["Region", info.region],
        ["Country", `${info.flag?.emoji ?? ""} ${info.country}`.trim()],
        ["Provider", info.connection?.isp],
        ["Organization", info.connection?.org],
        ["ASN", info.connection ? `AS${info.connection.asn}` : undefined],
        ["Time zone", info.timezone?.id],
      ]
    : [];

  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] });

  const outline = (title: string, icon: keyof typeof Ionicons.glyphMap, onPress: () => void) => (
    <Pressable onPress={onPress} style={[styles.button, { borderColor: c.accent }]}>
      <Ionicons name={icon} size={18} color={c.accent} />
      <Text style={{ color: c.accent, fontWeight: "700" }}>{title}</Text>
    </Pressable>
  );

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}>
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
        <Animated.View style={{ gap: 12, opacity: anim, transform: [{ translateY }] }}>
          <Pressable
            onPress={() => Clipboard.setStringAsync(info.ip).then(() => setCopied(true))}
            style={[card, styles.hero]}
          >
            <Ionicons name="earth" size={40} color={c.accent} />
            <Text style={{ color: c.muted }}>Your public {info.type} address</Text>
            <Text style={[styles.ip, { color: c.text }]} adjustsFontSizeToFit numberOfLines={1}>{info.ip}</Text>
            <Text style={{ color: c.accent }}>{copied ? "Copied" : "Tap to copy"}</Text>
          </Pressable>

          <View style={card}>
            {rows.map(([label, value]) => (
              <CopyRow key={label} label={label} value={value || "Unknown"} />
            ))}
          </View>

          {outline("Approximate location", "map-outline", () =>
            Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${info.latitude},${info.longitude}`)
          )}
          {outline("WHOIS this IP", "id-card-outline", () =>
            router.push({ pathname: "/tools/whois", params: { query: info.ip } } as unknown as Href)
          )}
          <ShareButton message={[`Public IP: ${info.ip}`, ...rows.map(([label, value]) => `${label}: ${value || "Unknown"}`)].join("\n")} />
        </Animated.View>
      )}

      {!loading && outline("Refresh", "refresh", load)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  card: { padding: 14, borderRadius: 6, borderWidth: 1 },
  hero: { alignItems: "center", gap: 6, paddingVertical: 20 },
  ip: { fontSize: 30, fontWeight: "800", fontFamily: mono },
  button: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, padding: 14, borderRadius: 6, borderWidth: 1 },
});
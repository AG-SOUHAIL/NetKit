import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import * as Network from "expo-network";
import { useCallback, useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

const LABELS: Record<string, string> = {
  WIFI: "Wi-Fi",
  CELLULAR: "Mobile data",
  ETHERNET: "Ethernet",
  VPN: "VPN",
};

const mono = Platform.select({ ios: "Menlo", default: "monospace" });

export default function NetworkCard() {
  const c = useColors();
  const [info, setInfo] = useState({ label: "Checking…", ip: "", online: false });

  const load = useCallback(async () => {
    setInfo({ label: "Checking…", ip: "", online: false });
    try {
      const state = await Network.getNetworkStateAsync();
      const ip = await Network.getIpAddressAsync();
      const online = !!state.isConnected;
      setInfo({
        label: online ? LABELS[String(state.type)] ?? "Connected" : "Offline",
        ip: online && ip !== "0.0.0.0" ? ip : "",
        online,
      });
    } catch {
      setInfo({ label: "Unavailable", ip: "", online: false });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Pressable
      onPress={load}
      style={({ pressed }) => [styles.wrap, { borderColor: c.line, opacity: pressed ? 0.6 : 1 }]}
    >
      <View style={styles.info}>
        <View style={styles.status}>
          <View style={[styles.dot, { backgroundColor: info.online ? "#22C55E" : c.muted }]} />
          <Text style={{ color: c.muted }}>{info.label}</Text>
        </View>
        <Text style={[styles.ip, { color: c.text }]}>{info.ip || "No IP address"}</Text>
      </View>
      <Ionicons name="refresh" size={20} color={c.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", paddingBottom: 16, borderBottomWidth: 1 },
  info: { flex: 1, gap: 6 },
  status: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  ip: { fontSize: 28, fontWeight: "700", fontFamily: mono },
});
import CopyRow, { mono } from "@/components/CopyRow";
import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import * as Network from "expo-network";
import { useCallback, useEffect, useState } from "react";
import { Linking, PermissionsAndroid, Pressable, StyleSheet, Text, View } from "react-native";
import { Wifi, wifiInfo } from "../../modules/net-ping";

const LABELS: Record<string, string> = {
  WIFI: "Wi-Fi",
  CELLULAR: "Mobile data",
  ETHERNET: "Ethernet",
  VPN: "VPN",
};

const quality = (dbm: number) => (dbm >= -55 ? "Excellent" : dbm >= -67 ? "Good" : dbm >= -75 ? "Fair" : "Weak");

function band(mhz: number) {
  if (mhz >= 5955) return `6 GHz, channel ${(mhz - 5950) / 5}`;
  if (mhz >= 5000) return `5 GHz, channel ${(mhz - 5000) / 5}`;
  return `2.4 GHz, channel ${mhz === 2484 ? 14 : (mhz - 2407) / 5}`;
}

export default function NetworkCard() {
  const c = useColors();
  const [info, setInfo] = useState({ label: "Checking…", ip: "", online: false, isWifi: false });
  const [wifi, setWifi] = useState<Wifi | null>(null); // null = details closed

  const load = useCallback(async () => {
    setWifi(null);
    setInfo({ label: "Checking…", ip: "", online: false, isWifi: false });
    try {
      const state = await Network.getNetworkStateAsync();
      const ip = await Network.getIpAddressAsync();
      const online = !!state.isConnected;
      setInfo({
        label: online ? LABELS[String(state.type)] ?? "Connected" : "Offline",
        ip: online && ip !== "0.0.0.0" ? ip : "",
        online,
        isWifi: online && state.type === Network.NetworkStateType.WIFI,
      });
    } catch {
      setInfo({ label: "Unavailable", ip: "", online: false, isWifi: false });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async () => {
    if (wifi) return setWifi(null);
    try {
      // Without it, Android hides the network name
      await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
      setWifi(await wifiInfo());
    } catch {
      setWifi(null);
    }
  };

  const rows: [string, string | undefined][] = wifi
    ? [
        ["Network name", wifi.ssid ?? "Allow location and turn it on"],
        ["Signal", `${wifi.signal} dBm (${quality(wifi.signal)})`],
        ["Band", band(wifi.frequency)],
        ["Link speed", `${wifi.speed} Mbps`],
        ["Access point (BSSID)", wifi.bssid],
        ["Subnet", wifi.prefix === undefined ? undefined : `${info.ip}/${wifi.prefix}`],
        ["Gateway", wifi.gateway],
        ["DNS", wifi.dns.join(", ")],
      ]
    : [];

  return (
    <View style={[styles.wrap, { borderColor: c.line }]}>
      <View style={styles.top}>
        <View style={styles.info}>
          <View style={styles.status}>
            <View style={[styles.dot, { backgroundColor: info.online ? "#22C55E" : c.muted }]} />
            <Text style={{ color: c.muted }}>{info.label}</Text>
          </View>
          <Text style={[styles.ip, { color: c.text }]}>{info.ip || "No IP address"}</Text>
        </View>
        <Pressable onPress={load} hitSlop={10} accessibilityLabel="Refresh">
          <Ionicons name="refresh" size={20} color={c.accent} />
        </Pressable>
      </View>

      {info.isWifi && (
        <Pressable onPress={toggle} style={[styles.badge, { borderColor: c.accent }]}>
          <Ionicons name="wifi" size={16} color={c.accent} />
          <Text style={{ color: c.accent, fontWeight: "700" }}>Wi-Fi details</Text>
          <Ionicons name={wifi ? "chevron-up" : "chevron-down"} size={16} color={c.accent} />
        </Pressable>
      )}

      {wifi && (
        <View>
          {rows.map(([label, value]) => (value ? <CopyRow key={label} label={label} value={value} /> : null))}
          <Pressable onPress={() => Linking.sendIntent("android.settings.WIFI_SETTINGS")} style={styles.link}>
            <Text style={{ color: c.accent }}>See the password in Wi-Fi settings</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: 16, borderBottomWidth: 1, gap: 12 },
  top: { flexDirection: "row", alignItems: "center" },
  info: { flex: 1, gap: 6 },
  status: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  ip: { fontSize: 28, fontWeight: "700", fontFamily: mono },
  badge: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, borderWidth: 1 },
  link: { paddingVertical: 12 },
});
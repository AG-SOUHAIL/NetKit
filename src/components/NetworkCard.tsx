import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import * as Network from "expo-network";
import { useCallback, useEffect, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";

export default function NetworkCard() {
  const c = useColors();
  const [info, setInfo] = useState({ type: "Checking…", ip: "" });

  // Animated values
  const [spin] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));
  const [scale] = useState(() => new Animated.Value(1));

  const load = useCallback(async () => {
    spin.setValue(0);
    fade.setValue(0.2); // dim the old value

    // One full turn of the icon
    Animated.timing(spin, {
      toValue: 1,
      duration: 700, // change the speed here
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    try {
      const state = await Network.getNetworkStateAsync();
      const ip = await Network.getIpAddressAsync();
      setInfo({ type: state.isConnected ? String(state.type) : "Offline", ip });
    } catch {
      setInfo({ type: "Unavailable", ip: "" });
    }

    // Fade the new value in
    Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [spin, fade]);

  useEffect(() => {
    load();
  }, [load]);

  const press = (toValue: number) =>
    Animated.spring(scale, { toValue, useNativeDriver: true }).start();

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

  return (
    <Pressable onPress={load} onPressIn={() => press(0.96)} onPressOut={() => press(1)}>
      <Animated.View
        style={[styles.card, { borderColor: c.line, backgroundColor: c.card, transform: [{ scale }] }]}
      >
        <View style={styles.row}>
          <Text style={{ color: c.muted }}>Connection: {info.type}</Text>
          <Animated.View style={{ transform: [{ rotate }] }}>
            <Ionicons name="refresh" size={20} color={c.accent} />
          </Animated.View>
        </View>
        <Animated.Text style={[styles.ip, { color: c.text, opacity: fade }]}>
          {info.ip || "No IP address"}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 16, borderWidth: 1 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ip: { fontSize: 22, fontWeight: "700", marginTop: 4 },
});
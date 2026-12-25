import { useColors } from "@/constants/colors";
import { diagnose, Step } from "@/lib/doctor";
import { Ionicons } from "@expo/vector-icons";
import * as Network from "expo-network";
import { Href, router, Stack } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TITLES = ["Network", "IP address", "Router", "Internet", "DNS and web"];

const FIXES: Record<string, string[]> = {
  Network: ["Turn airplane mode off.", "Turn Wi-Fi off and on again."],
  "IP address": ["Forget the Wi-Fi network and join it again.", "Restart the router.", "Check that DHCP is enabled on the router."],
  Router: ["Move closer to the router.", "Open the router's admin page to find its address."],
  Internet: ["Restart the modem and router.", "Check the cables and the router's internet light.", "Try mobile data, then call your provider."],
  "DNS and web": ["Set the DNS server to 1.1.1.1 or 8.8.8.8.", "Open a browser to look for a login page.", "Check the date and time."],
};

const LOOK = {
  ok: { icon: "checkmark-circle", color: "#22C55E" },
  warn: { icon: "alert-circle", color: "#F59E0B" },
  fail: { icon: "close-circle", color: "#EF4444" },
} as const;

export default function Doctor() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [titles, setTitles] = useState(TITLES);
  const [steps, setSteps] = useState<Step[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [time, setTime] = useState("");

  const start = async () => {
    setBusy(true);
    setSteps([]);
    setError("");
    setTime("");
    try {
      const state = await Network.getNetworkStateAsync();
      // No router check on mobile data
      setTitles(state.type === Network.NetworkStateType.WIFI ? TITLES : TITLES.filter((t) => t !== "Router"));
      await diagnose((step) => setSteps((old) => [...old, step]));
      setTime(new Date().toLocaleTimeString());
    } catch (e) {
      setError(`Stopped: ${e instanceof Error ? e.message : String(e)}`);
    }
    setBusy(false);
  };

  const failed = steps.find((s) => s.status === "fail");
  const warned = steps.some((s) => s.status === "warn");
  const done = !busy && time !== "";

  const verdict = busy
    ? { icon: "pulse" as const, color: c.accent, title: "Checking your connection…" }
    : !done
      ? { icon: "medkit" as const, color: c.accent, title: error || "Ready to check" }
      : failed
        ? { ...LOOK.fail, title: `Problem found: ${failed.title}` }
        : warned
          ? { ...LOOK.warn, title: "Online, with a warning" }
          : { ...LOOK.ok, title: "Everything works" };

  const report = () =>
    Share.share({
      message: [`NetKit report, ${time}`, ...steps.map((s) => `${s.status.toUpperCase()} ${s.title}: ${s.detail}`)].join("\n"),
    });

  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}>
      <Stack.Screen
        options={{
          title: "Connection doctor",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/doctor-help" as Href)} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={styles.hero}>
        <Ionicons name={verdict.icon} size={72} color={verdict.color} />
        <Text style={[styles.verdict, { color: c.text }]}>{verdict.title}</Text>
        {done && <Text style={{ color: c.muted }}>Checked at {time}</Text>}
      </View>

      <View style={card}>
        {titles.map((title) => {
          const step = steps.find((s) => s.title === title);
          const running = busy && !step && title === titles[steps.length];
          return (
            <View key={title} style={styles.row}>
              <View style={styles.iconBox}>
                {running ? (
                  <ActivityIndicator color={c.accent} />
                ) : (
                  <Ionicons
                    name={step ? LOOK[step.status].icon : "ellipse-outline"}
                    size={24}
                    color={step ? LOOK[step.status].color : c.line}
                  />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontWeight: "700" }}>{title}</Text>
                <Text style={{ color: c.muted }}>
                  {step ? step.detail : running ? "Checking…" : done ? "Not checked" : "Waiting"}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {!busy && steps.filter((s) => s.status !== "ok").map((s) => (
        <View key={s.title} style={card}>
          <Text style={{ color: c.text, fontWeight: "700" }}>What to try</Text>
          {FIXES[s.title]?.map((fix) => (
            <Text key={fix} style={{ color: c.muted }}>• {fix}</Text>
          ))}
        </View>
      ))}

      <Pressable onPress={start} disabled={busy} style={[styles.button, { backgroundColor: c.accent, opacity: busy ? 0.5 : 1 }]}>
        <Text style={{ color: c.bg, fontWeight: "700" }}>{done ? "Check again" : "Check my connection"}</Text>
      </Pressable>

      {done && (failed || warned) && Platform.OS === "android" && (
        <Pressable onPress={() => Linking.sendIntent("android.settings.WIFI_SETTINGS")} style={styles.button}>
          <Text style={{ color: c.accent, fontWeight: "700" }}>Open Wi-Fi settings</Text>
        </Pressable>
      )}
      {done && (
        <Pressable onPress={report} style={styles.button}>
          <Text style={{ color: c.accent, fontWeight: "700" }}>Share report</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14 },
  hero: { alignItems: "center", gap: 8, paddingVertical: 12 },
  verdict: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  card: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBox: { width: 26, alignItems: "center" },
  button: { padding: 14, borderRadius: 12, alignItems: "center" },
});
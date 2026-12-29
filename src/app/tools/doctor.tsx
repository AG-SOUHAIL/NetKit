import { useColors } from "@/constants/colors";
import { diagnose, Step } from "@/lib/doctor";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Network from "expo-network";
import { Href, router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Animated, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TITLES = ["Network", "IP address", "Router", "Internet", "DNS and web"];

const FIXES: Record<string, string[]> = {
  Network: ["Turn airplane mode off.", "Turn Wi-Fi off and on again."],
  "IP address": ["Forget the Wi-Fi network and join it again.", "Restart the router.", "Check that DHCP is enabled on the router."],
  Router: ["Move closer to the router.", "Open the router's admin page to find its address."],
  Internet: ["Restart the modem and router.", "Check the cables and the router's internet light.", "Try mobile data, then call your provider."],
  "DNS and web": ["Set the DNS server to 1.1.1.1 or 8.8.8.8.", "Open a browser to look for a login page.", "Check the date and time."],
};

// A tool that helps to dig further: [label, route]
const TOOL_FOR: Record<string, [string, string]> = {
  Router: ["Ping & trace", "/tools/ping"],
  Internet: ["Ping & trace", "/tools/ping"],
  "DNS and web": ["DNS lookup", "/tools/dns"],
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
  const [last, setLast] = useState("");
  const [pulse] = useState(() => new Animated.Value(1));
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    AsyncStorage.getItem("lastDoctor").then((v) => setLast(v ?? ""));
  }, []);

  // The icon beats while checking
  useEffect(() => {
    if (!busy) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.15, duration: 500, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(1);
    };
  }, [busy, pulse]);

  useEffect(() => {
    Animated.timing(progress, { toValue: steps.length / titles.length, duration: 400, useNativeDriver: false }).start();
  }, [steps.length, titles.length, progress]);

  const start = async () => {
    setBusy(true);
    setSteps([]);
    setError("");
    setTime("");
    try {
      const state = await Network.getNetworkStateAsync();
      // No router check on mobile data
      setTitles(state.type === Network.NetworkStateType.WIFI ? TITLES : TITLES.filter((t) => t !== "Router"));
      const found: Step[] = [];
      await diagnose((step) => {
        found.push(step);
        setSteps([...found]);
      });
      const now = new Date();
      setTime(now.toLocaleTimeString());
      const problem = found.find((s) => s.status === "fail");
      const summary = `${now.toLocaleString()}: ${problem ? `problem at ${problem.title}` : found.some((s) => s.status === "warn") ? "warning" : "all good"}`;
      setLast(summary);
      await AsyncStorage.setItem("lastDoctor", summary);
    } catch (e) {
      setError(`Stopped: ${e instanceof Error ? e.message : String(e)}`);
    }
    setBusy(false);
  };

  const failed = steps.find((s) => s.status === "fail");
  const warned = steps.some((s) => s.status === "warn");
  const done = !busy && time !== "";
  const passed = steps.filter((s) => s.status === "ok").length;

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
      message: [`NetKit report, ${new Date().toLocaleDateString()} ${time}`, ...steps.map((s) => `${s.status.toUpperCase()} ${s.title}: ${s.detail}`)].join("\n"),
    });

  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];
  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

  const outline = (title: string, onPress: () => void) => (
    <Pressable onPress={onPress} style={[styles.button, { borderColor: c.accent }]}>
      <Text style={{ color: c.accent, fontWeight: "700" }}>{title}</Text>
    </Pressable>
  );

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

      <View style={[card, styles.hero]}>
        <Animated.View style={[styles.circle, { borderColor: verdict.color, transform: [{ scale: pulse }] }]}>
          <Ionicons name={verdict.icon} size={52} color={verdict.color} />
        </Animated.View>
        <Text style={[styles.verdict, { color: c.text }]}>{verdict.title}</Text>
        <Text style={{ color: c.muted, textAlign: "center" }}>
          {done ? `${passed} of ${titles.length} checks passed · ${time}` : last ? `Last check: ${last}` : "Takes a few seconds"}
        </Text>
        {(busy || done) && (
          <View style={[styles.track, { backgroundColor: c.line }]}>
            <Animated.View style={[styles.track, { width, backgroundColor: verdict.color }]} />
          </View>
        )}
      </View>

      <View>
        {titles.map((title, i) => {
          const step = steps.find((s) => s.title === title);
          const running = busy && !step && title === titles[steps.length];
          const color = step ? LOOK[step.status].color : c.line;
          const problem = !busy && step && step.status !== "ok";
          const tool = TOOL_FOR[title];
          return (
            <View key={title} style={styles.timeline}>
              <View style={styles.rail}>
                {running ? (
                  <ActivityIndicator color={c.accent} />
                ) : (
                  <Ionicons name={step ? LOOK[step.status].icon : "ellipse-outline"} size={26} color={color} />
                )}
                {i < titles.length - 1 && <View style={[styles.line, { backgroundColor: color }]} />}
              </View>
              <View style={[card, styles.stepCard, running && { borderColor: c.accent }]}>
                <Text style={{ color: c.text, fontWeight: "700" }}>{title}</Text>
                <Text style={{ color: c.muted }}>
                  {step ? step.detail : running ? "Checking…" : done ? "Not checked" : "Waiting"}
                </Text>
                {problem && (
                  <View style={[styles.fixes, { borderTopColor: c.line }]}>
                    <Text style={{ color: c.text, fontWeight: "700" }}>What to try</Text>
                    {FIXES[title]?.map((fix) => (
                      <Text key={fix} style={{ color: c.muted }}>• {fix}</Text>
                    ))}
                    {tool && (
                      <Pressable onPress={() => router.push(tool[1] as Href)} hitSlop={8}>
                        <Text style={{ color: c.accent, fontWeight: "700", paddingTop: 6 }}>Open {tool[0]}</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>

      <Pressable onPress={start} disabled={busy} style={[styles.button, { borderColor: c.accent, backgroundColor: c.accent, opacity: busy ? 0.5 : 1 }]}>
        <Text style={{ color: c.bg, fontWeight: "700" }}>{done ? "Check again" : "Check my connection"}</Text>
      </Pressable>

      {done && (failed || warned) && Platform.OS === "android" &&
        outline("Open Wi-Fi settings", () => Linking.sendIntent("android.settings.WIFI_SETTINGS"))}
      {done && outline("Share report", report)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  card: { padding: 14, borderRadius: 6, borderWidth: 1, gap: 6 },
  hero: { alignItems: "center", gap: 10, paddingVertical: 20 },
  circle: { width: 96, height: 96, borderRadius: 48, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  verdict: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  track: { alignSelf: "stretch", height: 6, borderRadius: 3 },
  timeline: { flexDirection: "row", gap: 10 },
  rail: { width: 28, alignItems: "center", paddingTop: 12 },
  line: { width: 2, flex: 1, marginTop: 4 },
  stepCard: { flex: 1, marginBottom: 10 },
  fixes: { borderTopWidth: 1, marginTop: 6, paddingTop: 8, gap: 4 },
  button: { padding: 14, borderRadius: 6, borderWidth: 1, alignItems: "center" },
});
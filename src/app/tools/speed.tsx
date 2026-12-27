import Gauge from "@/components/Gauge";
import { useColors } from "@/constants/colors";
import { testDownload, testPing, testUpload } from "@/lib/speed";
import { Ionicons } from "@expo/vector-icons";
import * as Network from "expo-network";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSetting } from "../../../hooks/useSetting";

type Result = { date: number; network: string; ping: number; down: number; up: number };

export default function Speed() {
  const c = useColors();
  const [warnData] = useSetting("warnData", true);
  const [history, setHistory] = useSetting<Result[]>("speedHistory", []);
  const [live, setLive] = useState(0);
  const [ping, setPing] = useState("-");
  const [down, setDown] = useState(0);
  const [up, setUp] = useState(0);
  const [step, setStep] = useState(""); // empty when not testing
  const [error, setError] = useState("");

  const start = async (network: string) => {
    setError("");
    setPing("-");
    setDown(0);
    setUp(0);
    setLive(0);
    try {
      setStep("Ping");
      const newPing = await testPing();
      setPing(String(newPing));
      setStep("Download");
      const newDown = await testDownload(setLive);
      setDown(newDown);
      setLive(0);
      setStep("Upload");
      const newUp = await testUpload(setLive);
      setUp(newUp);
      const result = { date: Date.now(), network, ping: newPing, down: newDown, up: newUp };
      setHistory([result, ...history].slice(0, 20)); // keep the last 20
    } catch {
      setError("The test failed. Check your connection or try again later.");
    }
    setLive(0);
    setStep("");
  };

  // Ask first when the phone is on mobile data
  const confirmStart = async () => {
    const state = await Network.getNetworkStateAsync().catch(() => null);
    const mobile = state?.type === Network.NetworkStateType.CELLULAR;
    const network = mobile ? "Mobile data" : state?.type === Network.NetworkStateType.WIFI ? "Wi-Fi" : "Other";

    if (warnData && mobile) {
      Alert.alert("You're on mobile data", "A speed test can use a lot of data.", [
        { text: "Cancel", style: "cancel" },
        { text: "Start anyway", onPress: () => start(network) },
      ]);
    } else {
      start(network);
    }
  };

  const clearHistory = () =>
    Alert.alert("Clear history?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: () => setHistory([]) },
    ]);

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page}>
      <Stack.Screen
        options={{
          title: "Speed test",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/speed-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <Gauge size={260} value={step ? live : down} label={step ? `${step}, Mbps` : "Download, Mbps"} />
      <Text style={{ color: c.text, fontSize: 16 }}>Ping: {ping} ms</Text>

      <View style={styles.gauges}>
        <Gauge size={130} value={down} label="Download" />
        <Gauge size={130} value={up} label="Upload" />
      </View>

      <Pressable
        onPress={confirmStart}
        disabled={step !== ""}
        style={[styles.button, { backgroundColor: c.accent, opacity: step ? 0.5 : 1 }]}
      >
        <Text style={{ color: c.bg, fontWeight: "700" }}>{step ? "Testing…" : "Start test"}</Text>
      </Pressable>
      <Text style={{ color: c.muted, textAlign: "center" }}>{error || "Uses a lot of data on fast connections"}</Text>

      {history.length > 0 && (
        <View style={styles.history}>
          <View style={styles.historyTop}>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>History</Text>
            <Pressable onPress={clearHistory} hitSlop={10}>
              <Text style={{ color: c.accent }}>Clear</Text>
            </Pressable>
          </View>

          {history.map((r) => (
            <View key={r.date} style={[styles.entry, { borderBottomColor: c.line }]}>
              <Text style={{ color: c.muted, fontSize: 13 }}>
                {new Date(r.date).toLocaleString()} · {r.network}
              </Text>
              <Text style={{ color: c.text }}>
                ↓ {r.down.toFixed(1)} Mbps   ↑ {r.up.toFixed(1)} Mbps   {r.ping} ms
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 18, alignItems: "center" },
  gauges: { flexDirection: "row", gap: 32 },
  button: { alignSelf: "stretch", padding: 16, borderRadius: 6, alignItems: "center" },
  history: { alignSelf: "stretch" },
  historyTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  entry: { paddingVertical: 12, gap: 4, borderBottomWidth: 1 },
});
import Gauge from "@/components/Gauge";
import { useColors } from "@/constants/colors";
import { testDownload, testPing, testUpload } from "@/lib/speed";
import { Ionicons } from "@expo/vector-icons";
import * as Network from "expo-network";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSetting } from "../../../hooks/useSetting";

export default function Speed() {
  const c = useColors();
  const [warnData] = useSetting("warnData", true);
  const [live, setLive] = useState(0);
  const [ping, setPing] = useState("-");
  const [down, setDown] = useState(0);
  const [up, setUp] = useState(0);
  const [step, setStep] = useState(""); // empty when not testing
  const [error, setError] = useState("");

  const start = async () => {
    setError("");
    setPing("-");
    setDown(0);
    setUp(0);
    setLive(0);
    try {
      setStep("Ping");
      setPing(String(await testPing()));
      setStep("Download");
      setDown(await testDownload(setLive));
      setLive(0);
      setStep("Upload");
      setUp(await testUpload(setLive));
    } catch {
      setError("The test failed. Check your connection or try again later.");
    }
    setLive(0);
    setStep("");
  };

  // Ask first when the phone is on mobile data
  const confirmStart = async () => {
    const state = await Network.getNetworkStateAsync().catch(() => null);
    if (warnData && state?.type === Network.NetworkStateType.CELLULAR) {
      Alert.alert("You're on mobile data", "A speed test can use a lot of data.", [
        { text: "Cancel", style: "cancel" },
        { text: "Start anyway", onPress: start },
      ]);
    } else {
      start();
    }
  };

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

      <View style={styles.row}>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 18, alignItems: "center" },
  row: { flexDirection: "row", gap: 32 },
  button: { alignSelf: "stretch", padding: 16, borderRadius: 6, alignItems: "center" },
});
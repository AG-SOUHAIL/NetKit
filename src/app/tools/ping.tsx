import { mono } from "@/components/CopyRow";
import { useColors } from "@/constants/colors";
import { probe } from "@/lib/scanner";
import { Ionicons } from "@expo/vector-icons";
import * as Network from "expo-network";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

const LOCAL_PORTS = [80, 443, 53, 22, 445]; // tried when the port is empty

// First port that answers and its time, or null
async function findPort(host: string, ports: number[]) {
  for (const port of ports) {
    const begin = Date.now();
    const state = await probe(host, port).catch(() => "none" as const);
    if (state !== "none") return { port, time: Date.now() - begin };
  }
  return null;
}

export default function Ping() {
  const c = useColors();
  const [host, setHost] = useState("google.com");
  const [port, setPort] = useState("443");
  const [replies, setReplies] = useState<(number | null)[]>([]);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("");

  const target = host.trim();
  const number = Number(port);
  const valid = target !== "" && (port === "" || (Number.isInteger(number) && number > 0 && number < 65536));

  const start = async (address: string, portText: string) => {
    setRunning(true);
    setReplies([]);
    let ports = portText === "" ? LOCAL_PORTS : [Number(portText)];
    for (let i = 0; i < 4; i++) {
      const reply = await findPort(address, ports);
      if (reply) ports = [reply.port]; // keep using the port that works
      setReplies((old) => [...old, reply?.time ?? null]);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    setRunning(false);
  };

  // The router is usually the .1 address of your Wi-Fi network
  const pingRouter = async () => {
    setMessage("");
    const state = await Network.getNetworkStateAsync().catch(() => null);
    const ip = await Network.getIpAddressAsync().catch(() => "0.0.0.0");
    if (state?.type !== Network.NetworkStateType.WIFI || ip === "0.0.0.0") {
      setMessage("Connect to Wi-Fi to ping your router.");
      return;
    }
    const gateway = ip.split(".").slice(0, 3).join(".") + ".1";
    setHost(gateway);
    setPort("");
    start(gateway, "");
  };

  const times = replies.filter((t): t is number => t !== null);
  const average = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
  const input = [styles.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }];

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title: "Ping",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/ping-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={styles.inputs}>
        <View style={{ flex: 3 }}>
          <Text style={{ color: c.muted }}>Host or IP address</Text>
          <TextInput style={input} value={host} onChangeText={setHost} autoCapitalize="none" autoCorrect={false} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.muted }}>Port</Text>
          <TextInput style={input} value={port} onChangeText={setPort} placeholder="Auto" placeholderTextColor={c.muted} keyboardType="number-pad" maxLength={5} />
        </View>
      </View>

      <Pressable
        onPress={() => start(target, port)}
        disabled={running || !valid}
        style={[styles.button, { backgroundColor: c.accent, opacity: running || !valid ? 0.5 : 1 }]}
      >
        <Text style={{ color: c.bg, fontWeight: "700" }}>{running ? "Pinging…" : "Ping"}</Text>
      </Pressable>

      <Pressable
        onPress={pingRouter}
        disabled={running}
        style={[styles.button, { borderWidth: 1, borderColor: c.accent, opacity: running ? 0.5 : 1 }]}
      >
        <Text style={{ color: c.accent, fontWeight: "700" }}>Ping my router</Text>
      </Pressable>
      {message !== "" && <Text style={{ color: c.muted }}>{message}</Text>}

      <View>
        {replies.map((time, i) => (
          <Text key={i} style={[styles.line, { color: c.text, borderBottomColor: c.line }]}>
            {i + 1}. {time === null ? "No reply" : `${time} ms`}
          </Text>
        ))}
      </View>

      {!running && replies.length > 0 && (
        <Text style={{ color: c.muted }}>
          {times.length}/{replies.length} replies
          {times.length > 0 && ` · min ${Math.min(...times)} · avg ${average} · max ${Math.max(...times)} ms`}
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 20 },
  inputs: { flexDirection: "row", gap: 12 },
  input: { marginTop: 6, padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 16, fontFamily: mono },
  button: { padding: 16, borderRadius: 6, alignItems: "center" },
  line: { fontFamily: mono, fontSize: 15, paddingVertical: 12, borderBottomWidth: 1 },
});
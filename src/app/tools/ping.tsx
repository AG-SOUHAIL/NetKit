import { mono } from "@/components/CopyRow";
import { useColors } from "@/constants/colors";
import { probe } from "@/lib/scanner";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ping } from "../../../modules/net-ping";

const MODES = ["Ping", "Traceroute", "TCP port"];

export default function Ping() {
  const c = useColors();
  const [mode, setMode] = useState(MODES[0]);
  const [host, setHost] = useState("google.com");
  const [port, setPort] = useState("443");
  const [lines, setLines] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const run = useRef(0); // changing it stops the current test

  useEffect(() => () => void run.current++, []);

  const stop = () => {
    run.current++;
    setRunning(false);
  };

  const start = async () => {
    const id = ++run.current;
    const target = host.trim();
    const add = (line: string) => id === run.current && setLines((old) => [...old, line]);
    setLines([]);
    setRunning(true);

    try {
      if (mode === "Traceroute") {
        let silent = 0;
        for (let ttl = 1; ttl <= 30 && silent < 5 && id === run.current; ttl++) {
          const r = await ping(target, ttl);
          if (r.kind === "none") {
            silent++;
            add(`${ttl}. *`);
            continue;
          }
          silent = 0;
          // A hop gives no time, so ping it directly (approximate)
          const time = r.time ?? (await ping(r.ip!)).time;
          add(`${ttl}. ${r.ip}  ${time === undefined ? "-" : `${time} ms`}`);
          if (r.kind === "reply") break;
        }
      } else {
        for (let i = 1; i <= 4 && id === run.current; i++) {
          if (mode === "Ping") {
            const r = await ping(target);
            add(r.kind === "reply" ? `${i}. ${r.ip}  ${r.time} ms` : `${i}. No reply`);
          } else {
            const begin = Date.now();
            const state = await probe(target, Number(port));
            const time = Date.now() - begin;
            add(`${i}. ${state === "none" ? "No answer" : `${state} (${time} ms)`}`);
          }
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
    } catch (e) {
      add(e instanceof Error ? e.message : "Test failed.");
    }
    if (id === run.current) setRunning(false);
  };

  const number = Number(port);
  const valid = host.trim() !== "" && (mode !== "TCP port" || (Number.isInteger(number) && number > 0 && number < 65536));
  const input = [styles.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }];

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title: "Ping & trace",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/ping-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={styles.row}>
        {MODES.map((m) => (
          <Pressable
            key={m}
            onPress={() => { stop(); setLines([]); setMode(m); }}
            style={[styles.chip, { backgroundColor: mode === m ? c.accent : c.card }]}
          >
            <Text style={{ color: mode === m ? c.bg : c.text }}>{m}</Text>
          </Pressable>
        ))}
      </View>

      <TextInput style={input} value={host} onChangeText={setHost} placeholder="Host or IP" placeholderTextColor={c.muted} autoCapitalize="none" autoCorrect={false} />
      {mode === "TCP port" && (
        <TextInput style={input} value={port} onChangeText={setPort} placeholder="Port" placeholderTextColor={c.muted} keyboardType="number-pad" maxLength={5} />
      )}

      <Pressable
        onPress={running ? stop : start}
        disabled={!running && !valid}
        style={[styles.button, { backgroundColor: c.accent, opacity: !running && !valid ? 0.5 : 1 }]}
      >
        <Text style={{ color: c.bg, fontWeight: "700" }}>{running ? "Stop" : "Start"}</Text>
      </Pressable>

      <View>
        {lines.map((line, i) => (
          <Text key={i} style={[styles.line, { color: c.text, borderBottomColor: c.line }]}>{line}</Text>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 16 },
  row: { flexDirection: "row", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
  input: { padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 16, fontFamily: mono },
  button: { padding: 16, borderRadius: 6, alignItems: "center" },
  line: { fontFamily: mono, fontSize: 15, paddingVertical: 10, borderBottomWidth: 1 },
});
import { mono } from "@/components/CopyRow";
import { useColors } from "@/constants/colors";
import { ownerOf } from "@/lib/owner";
import { probe } from "@/lib/scanner";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ping, wifiInfo } from "../../../modules/net-ping";

const MODES = [
  ["Ping", "pulse"],
  ["Traceroute", "git-network"],
  ["TCP port", "lock-open"],
] as const;
const GREEN = "#22C55E";
const AMBER = "#F59E0B";
const RED = "#EF4444";

// One ping attempt, traceroute hop or port check
type Item = { n: number; title: string; time?: number; color: string; detail?: string };

const speedColor = (ms: number) => (ms < 50 ? GREEN : ms < 150 ? AMBER : RED);

// Rings that spread out while a test runs
function Radar({ active, icon }: { active: boolean; icon: keyof typeof Ionicons.glyphMap }) {
  const c = useColors();
  const [rings] = useState(() => [0, 1, 2].map(() => new Animated.Value(0)));

  useEffect(() => {
    if (!active) return;
    const loops = rings.map((ring) =>
      Animated.loop(Animated.timing(ring, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true }))
    );
    const timers = loops.map((loop, i) => setTimeout(() => loop.start(), i * 500));
    return () => {
      timers.forEach(clearTimeout);
      loops.forEach((loop) => loop.stop());
      rings.forEach((ring) => ring.setValue(0));
    };
  }, [active, rings]);

  return (
    <View style={styles.radar}>
      {active &&
        rings.map((ring, i) => (
          <Animated.View
            key={i}
            style={[
              styles.circle,
              styles.ring,
              {
                borderColor: c.accent,
                opacity: ring.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.8, 0] }),
                transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 2] }) }],
              },
            ]}
          />
        ))}
      <View style={[styles.circle, { backgroundColor: c.accent }]}>
        <Ionicons name={icon} size={32} color={c.bg} />
      </View>
    </View>
  );
}

// Slides and fades its content in
function Appear({ children }: { children: ReactNode }) {
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true }).start();
  }, [anim]);
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] });
  return <Animated.View style={{ opacity: anim, transform: [{ translateY }] }}>{children}</Animated.View>;
}

// A bar that grows to its share of the slowest time
function Bar({ share, color }: { share: number; color: string }) {
  const c = useColors();
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(anim, { toValue: share, duration: 500, useNativeDriver: false }).start();
  }, [anim, share]);
  const width = anim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });
  return (
    <View style={[styles.track, { backgroundColor: c.line }]}>
      <Animated.View style={[styles.track, { width, backgroundColor: color }]} />
    </View>
  );
}

export default function Ping() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<string>("Ping");
  const [host, setHost] = useState("google.com");
  const [port, setPort] = useState("443");
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const run = useRef(0); // changing it stops the current test

  useEffect(() => () => void run.current++, []);

  const stop = () => {
    run.current++;
    setRunning(false);
  };

  const clear = () => {
    setItems([]);
    setError("");
  };

  const start = async () => {
    const id = ++run.current;
    const target = host.trim();
    const add = (item: Item) => id === run.current && setItems((old) => [...old, item]);
    clear();
    setRunning(true);

    try {
      if (mode === "Traceroute") {
        const gateway = (await wifiInfo().catch(() => null))?.gateway;
        let silent = 0;
        for (let ttl = 1; ttl <= 30 && silent < 5 && id === run.current; ttl++) {
          const r = await ping(target, ttl);
          if (id !== run.current) break;
          if (r.kind === "none") {
            silent++;
            add({ n: ttl, title: "*", color: c.muted, detail: "No answer from this hop" });
            continue;
          }
          silent = 0;
          // A hop gives no time, so ping it directly (approximate)
          const time = r.time ?? (await ping(r.ip!)).time;
          if (id !== run.current) break;
          add({ n: ttl, title: r.ip!, time, color: time === undefined ? c.muted : speedColor(time), detail: "Looking up owner…" });
          // Look up the owner without slowing down the trace
          ownerOf(r.ip!, gateway).then((owner) => {
            const detail = r.kind === "reply" ? `Destination · ${owner}` : owner;
            if (id === run.current) setItems((old) => old.map((h) => (h.n === ttl ? { ...h, detail } : h)));
          });
          if (r.kind === "reply") break;
        }
      } else {
        for (let n = 1; n <= 4 && id === run.current; n++) {
          if (mode === "Ping") {
            const r = await ping(target);
            if (r.kind === "reply") add({ n, title: r.ip!, time: r.time, color: speedColor(r.time!) });
            else add({ n, title: "No reply", color: RED });
          } else {
            const begin = Date.now();
            const state = await probe(target, Number(port));
            const time = Date.now() - begin;
            if (state === "open") add({ n, title: "Open", time, color: GREEN });
            else if (state === "closed") add({ n, title: "Closed", time, color: AMBER });
            else add({ n, title: "No answer", color: RED });
          }
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
    } catch (e) {
      if (id === run.current) setError(e instanceof Error ? e.message : "Test failed.");
    }
    if (id === run.current) setRunning(false);
  };

  const number = Number(port);
  const valid = host.trim() !== "" && (mode !== "TCP port" || (Number.isInteger(number) && number > 0 && number < 65536));
  const input = [styles.input, { color: c.text, backgroundColor: c.bg, borderColor: c.line }];
  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];

  const times = items.flatMap((i) => (i.time === undefined ? [] : [i.time]));
  const slowest = Math.max(1, ...times);
  const lost = items.length ? Math.round(((items.length - times.length) / items.length) * 100) : 0;
  const stats = times.length
    ? [
        ["Loss", `${lost}%`],
        ["Min", `${Math.round(Math.min(...times))}`],
        ["Avg", `${Math.round(times.reduce((a, b) => a + b, 0) / times.length)}`],
        ["Max", `${Math.round(slowest)}`],
      ]
    : [];

  const status = running
    ? mode === "Traceroute" ? `Tracing… hop ${items.length + 1}` : `Testing… ${items.length} of 4`
    : items.length ? "Done" : "Ready";

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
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
        {MODES.map(([name, icon]) => (
          <Pressable
            key={name}
            onPress={() => { stop(); clear(); setMode(name); }}
            style={[styles.tab, { backgroundColor: mode === name ? c.accent : c.card }]}
          >
            <Ionicons name={icon} size={18} color={mode === name ? c.bg : c.muted} />
            <Text style={{ color: mode === name ? c.bg : c.text }}>{name}</Text>
          </Pressable>
        ))}
      </View>

      <Radar active={running} icon={MODES.find(([name]) => name === mode)![1]} />
      <Text style={{ color: c.muted, textAlign: "center" }}>{status}</Text>

      <View style={card}>
        <TextInput style={input} value={host} onChangeText={setHost} placeholder="Host or IP" placeholderTextColor={c.muted} autoCapitalize="none" autoCorrect={false} />
        {mode === "TCP port" && (
          <TextInput style={input} value={port} onChangeText={setPort} placeholder="Port" placeholderTextColor={c.muted} keyboardType="number-pad" maxLength={5} />
        )}
        <Pressable
          onPress={running ? stop : start}
          disabled={!running && !valid}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: running ? RED : c.accent, opacity: !running && !valid ? 0.5 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <Text style={{ color: running ? "#FFFFFF" : c.bg, fontWeight: "700" }}>{running ? "Stop" : "Start"}</Text>
        </Pressable>
      </View>

      {error !== "" && <Text style={{ color: RED }}>{error}</Text>}

      {mode !== "Traceroute" && stats.length > 0 && (
        <View style={[card, styles.row]}>
          {stats.map(([label, value]) => (
            <View key={label} style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ color: c.text, fontSize: 22, fontWeight: "800" }}>{value}</Text>
              <Text style={{ color: c.muted }}>{label === "Loss" ? label : `${label} ms`}</Text>
            </View>
          ))}
        </View>
      )}

      <View>
        {items.map((item, index) => (
          <Appear key={item.n}>
            <View style={styles.timeline}>
              {/* The dot and line that link the steps */}
              <View style={styles.rail}>
                <View style={[styles.dot, { backgroundColor: item.color }]}>
                  <Text style={styles.number}>{item.n}</Text>
                </View>
                {index < items.length - 1 && <View style={[styles.line, { backgroundColor: c.line }]} />}
              </View>
              <View style={[card, { flex: 1, marginBottom: 10 }]}>
                <View style={styles.between}>
                  <Text selectable style={{ color: c.text, fontFamily: mono, fontSize: 15, flex: 1 }}>{item.title}</Text>
                  <Text style={{ color: item.color, fontWeight: "700" }}>{item.time === undefined ? "-" : `${item.time} ms`}</Text>
                </View>
                {item.detail !== undefined && <Text style={{ color: c.muted }}>{item.detail}</Text>}
                {item.time !== undefined && <Bar share={item.time / slowest} color={item.color} />}
              </View>
            </View>
          </Appear>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14 },
  row: { flexDirection: "row", gap: 8 },
  tab: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 10, borderRadius: 6 },
  radar: { height: 130, alignItems: "center", justifyContent: "center" },
  circle: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", borderWidth: 2 },
  card: { padding: 12, borderRadius: 6, borderWidth: 1, gap: 8 },
  input: { padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 16, fontFamily: mono },
  button: { padding: 16, borderRadius: 6, alignItems: "center" },
  between: { flexDirection: "row", alignItems: "center", gap: 8 },
  timeline: { flexDirection: "row", gap: 10 },
  rail: { alignItems: "center", width: 28 },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  number: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  line: { width: 2, flex: 1 },
  track: { height: 6, borderRadius: 3 },
});
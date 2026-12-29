import { mono } from "@/components/CopyRow";
import { useColors } from "@/constants/colors";
import { Journey, JOURNEYS, Node } from "@/constants/journeys";
import { lookup } from "@/lib/dns";
import { Ionicons } from "@expo/vector-icons";
import { Href, router, Stack } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Line } from "react-native-svg";

const ICONS = { p: "phone-portrait", r: "wifi", d: "book", s: "server" } as const;
const SPEEDS = [["1×", 1800], ["2×", 900], ["0.5×", 3500]] as const;
const HEIGHT = 230;
const NODE = 48;

export default function JourneyScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const width = useWindowDimensions().width - 24;
  const [journey, setJourney] = useState<Journey>(JOURNEYS[0]);
  const [site, setSite] = useState("google.com");
  const [ip, setIp] = useState("");
  const [name, setName] = useState("");
  const [sent, setSent] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [auto, setAuto] = useState(true); // continue to the next step
  const [done, setDone] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pos] = useState(() => new Animated.Value(0));
  const list = useRef<ScrollView>(null);
  const rows = useRef<number[]>([]); // position of each step in the list

  const points: Record<Node, [number, number]> = {
    d: [width * 0.18, 30],
    s: [width * 0.82, 30],
    r: [width * 0.5, 105],
    p: [width * 0.5, 185],
  };
  const labels = { p: "Your phone", r: "Router", d: "DNS server", s: journey.server };
  const nodes = (["p", "r", "d", "s"] as Node[]).filter(
    (n) => n === "r" || journey.hops.some((h) => h.from === n || h.to === n)
  );
  const hop = sent ? journey.hops[index] : undefined;
  const last = journey.hops.length - 1;
  const fill = (text: string) => text.replace(/\{site\}/g, name).replace(/\{ip\}/g, ip);
  const duration = SPEEDS[speed][1];

  // Animate the current step
  useEffect(() => {
    if (!playing) return;
    pos.setValue(0);
    const animation = Animated.timing(pos, { toValue: 1, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    animation.start(({ finished }) => {
      if (!finished) return;
      if (auto && index < last) setIndex(index + 1);
      else {
        setPlaying(false);
        if (index === last) setDone(true);
      }
    });
    return () => animation.stop();
  }, [playing, auto, index, duration, last, pos]);

  // Keep the current step visible
  useEffect(() => {
    const timer = setTimeout(() => list.current?.scrollTo({ y: Math.max(0, (rows.current[index] ?? 0) - 40), animated: true }), 100);
    return () => clearTimeout(timer);
  }, [index, sent]);

  const choose = (next: Journey) => {
    rows.current = [];
    setJourney(next);
    setSent(false);
    setPlaying(false);
    setIndex(0);
    setDone(false);
    setError("");
  };

  // Show one step on its own
  const go = (i: number) => {
    setAuto(false);
    setDone(false);
    setIndex(i);
    setPlaying(true);
  };

  const playPause = () => {
    if (done) setIndex(0);
    setAuto(true);
    setDone(false);
    setPlaying(done || !playing);
  };

  const start = async () => {
    setError("");
    setPlaying(false);
    if (journey.needsSite) {
      const host = site.trim().replace(/^https?:\/\//i, "").split("/")[0];
      if (!host) return;
      setLoading(true);
      try {
        const found = (await lookup(host, "A")).find((r) => r.type === 1)?.data;
        if (!found) throw new Error();
        setName(host);
        setIp(found);
      } catch {
        setError("Couldn't find that site. Check the name and your connection.");
        setLoading(false);
        return;
      }
      setLoading(false);
    }
    setIndex(0);
    setDone(false);
    setAuto(true);
    setSent(true);
    setPlaying(true);
  };

  // The moving dot. "lag" makes the trail.
  const dot = (lag: number, size: number, opacity: number) => {
    if (!hop) return null;
    const a = points[hop.from];
    const b = points[hop.to];
    // Pass through the router, unless the step starts or ends there
    const direct = hop.from === "r" || hop.to === "r";
    const middle = direct ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : points.r;
    const t = Animated.subtract(pos, lag);
    const along = (axis: 0 | 1) =>
      t.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [a[axis] - size / 2, middle[axis] - size / 2, b[axis] - size / 2],
        extrapolate: "clamp",
      });
    return (
      <Animated.View
        key={lag}
        style={{
          position: "absolute", left: 0, top: 0, width: size, height: size, borderRadius: size / 2,
          alignItems: "center", justifyContent: "center", backgroundColor: journey.color, opacity,
          transform: [{ translateX: along(0) }, { translateY: along(1) }],
        }}
      >
        {lag === 0 && <Ionicons name="mail" size={14} color="#FFFFFF" />}
      </Animated.View>
    );
  };

  const control = (icon: keyof typeof Ionicons.glyphMap, label: string, onPress: () => void, disabled = false) => (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={[styles.control, { borderColor: journey.color, opacity: disabled ? 0.35 : 1 }]}>
      <Ionicons name={icon} size={22} color={journey.color} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          title: "Packet journey",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/journey-help" as Href)} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      {/* This part stays in place */}
      <View style={[styles.top, { borderBottomColor: c.line }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {JOURNEYS.map((item) => (
            <Pressable key={item.id} disabled={loading} onPress={() => choose(item)} style={[styles.chip, { backgroundColor: journey.id === item.id ? item.color : c.card }]}>
              <Text style={{ color: journey.id === item.id ? "#FFFFFF" : c.text, fontWeight: "600" }}>{item.id}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.send}>
          {journey.needsSite && (
            <TextInput
              style={[styles.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }]}
              value={site}
              onChangeText={setSite}
              editable={!loading}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              onSubmitEditing={start}
            />
          )}
          <Pressable onPress={start} disabled={loading} style={[styles.button, { backgroundColor: journey.color, opacity: loading ? 0.5 : 1, flex: journey.needsSite ? 0 : 1 }]}>
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>{loading ? "…" : `Send ${journey.id}`}</Text>
          </Pressable>
        </View>
        {error !== "" && <Text style={{ color: "#EF4444" }}>{error}</Text>}

        <View style={{ width, height: HEIGHT }}>
          <Svg width={width} height={HEIGHT}>
            {nodes.filter((n) => n !== "r").map((n) => (
              <Line key={n} x1={points.r[0]} y1={points.r[1]} x2={points[n][0]} y2={points[n][1]} stroke={c.line} strokeWidth={3} strokeDasharray={[6, 6]} />
            ))}
          </Svg>

          {nodes.map((n) => {
            const active = hop && (hop.from === n || hop.to === n);
            return (
              <View key={n} style={{ position: "absolute", left: points[n][0] - 55, top: points[n][1] - NODE / 2, width: 110, alignItems: "center" }}>
                <View style={[styles.node, { backgroundColor: c.card, borderColor: active ? journey.color : c.line }]}>
                  <Ionicons name={ICONS[n]} size={22} color={active ? journey.color : c.text} />
                </View>
                <Text style={{ color: c.muted, fontSize: 11 }}>{labels[n]}</Text>
              </View>
            );
          })}

          {!done && [dot(0.12, 12, 0.25), dot(0.06, 18, 0.5), dot(0, 28, 1)]}
        </View>

        {hop && (
          <View style={styles.controls}>
            {control("play-skip-back", "Previous step", () => go(index - 1), index === 0)}
            {control(done ? "refresh" : playing ? "pause" : "play", done ? "Replay" : playing ? "Pause" : "Play", playPause)}
            {control("play-skip-forward", "Next step", () => go(index + 1), index === last)}
            <Pressable onPress={() => setSpeed((speed + 1) % SPEEDS.length)} style={[styles.control, { borderColor: c.line }]} accessibilityLabel="Change speed">
              <Text style={{ color: c.text, fontWeight: "700" }}>{SPEEDS[speed][0]}</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Only the checkpoints scroll */}
      <ScrollView ref={list} contentContainerStyle={{ padding: 12, gap: 8, paddingBottom: insets.bottom + 24 }}>
        {journey.hops.map((h, i) => {
          const current = sent && i === index;
          const passed = sent && (i < index || done);
          return (
            <Pressable
              key={`${journey.id}-${i}`}
              disabled={!sent}
              onPress={() => go(i)}
              onLayout={(e) => (rows.current[i] = e.nativeEvent.layout.y)}
              style={[styles.step, { backgroundColor: current ? c.card : "transparent", borderColor: current ? journey.color : c.line }]}
            >
              <Ionicons
                name={passed ? "checkmark-circle" : current ? "radio-button-on" : "ellipse-outline"}
                size={20}
                color={passed || current ? journey.color : c.muted}
              />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: passed || current ? c.text : c.muted, fontWeight: current ? "800" : "400" }}>{i + 1}. {h.name}</Text>
                {current && (
                  <>
                    <Text style={{ color: journey.color, fontSize: 12 }}>{labels[h.from]} → {labels[h.to]}</Text>
                    <Text style={{ color: c.text, lineHeight: 20 }}>{fill(h.text)}</Text>
                  </>
                )}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { padding: 12, gap: 8, borderBottomWidth: 1 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 6 },
  send: { flexDirection: "row", gap: 8 },
  input: { flex: 1, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, borderWidth: 1, fontSize: 15, fontFamily: mono },
  button: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  node: { width: NODE, height: NODE, borderRadius: NODE / 2, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  controls: { flexDirection: "row", justifyContent: "center", gap: 10 },
  control: { width: 60, height: 40, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  step: { flexDirection: "row", gap: 10, padding: 10, borderRadius: 6, borderWidth: 1 },
});
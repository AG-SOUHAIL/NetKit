import { useColors } from "@/constants/colors";
import { Journey, JOURNEYS, Node } from "@/constants/journeys";
import { lookup } from "@/lib/dns";
import { Ionicons } from "@expo/vector-icons";
import { Href, router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Line } from "react-native-svg";

const ICONS = { p: "phone-portrait", r: "wifi", d: "book", s: "server" } as const;
const HEIGHT = 340;

export default function JourneyScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const width = useWindowDimensions().width - 32;
  const [journey, setJourney] = useState<Journey>(JOURNEYS[0]);
  const [site, setSite] = useState("google.com");
  const [ip, setIp] = useState("");
  const [name, setName] = useState("");
  const [sent, setSent] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);
  const [slow, setSlow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pos] = useState(() => new Animated.Value(0));

  const points: Record<Node, [number, number]> = {
    d: [width * 0.2, 50],
    s: [width * 0.8, 50],
    r: [width * 0.5, 165],
    p: [width * 0.5, 280],
  };
  const labels = { p: "Your phone", r: "Router", d: "DNS server", s: journey.server };
  const nodes = (["p", "r", "d", "s"] as Node[]).filter(
    (n) => n === "r" || journey.hops.some((h) => h.from === n || h.to === n)
  );
  const hop = sent ? journey.hops[index] : undefined;
  const fill = (text: string) => text.replace(/\{site\}/g, name).replace(/\{ip\}/g, ip);

  // Animate the current step, then move to the next one
  useEffect(() => {
    if (!playing) return;
    pos.setValue(0);
    const animation = Animated.timing(pos, {
      toValue: 1,
      duration: slow ? 3500 : 1800,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (!finished) return;
      if (index < journey.hops.length - 1) setIndex(index + 1);
      else {
        setPlaying(false);
        setDone(true);
      }
    });
    return () => animation.stop();
  }, [playing, index, slow, journey, pos]);

  const choose = (next: Journey) => {
    setJourney(next);
    setSent(false);
    setPlaying(false);
    setIndex(0);
    setError("");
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
        {lag === 0 && <Ionicons name="mail" size={18} color="#FFFFFF" />}
      </Animated.View>
    );
  };

  const button = (title: string, onPress: () => void) => (
    <Pressable onPress={onPress} style={{ flex: 1, padding: 12, borderRadius: 12, alignItems: "center", backgroundColor: c.card }}>
      <Text style={{ color: c.accent, fontWeight: "700" }}>{title}</Text>
    </Pressable>
  );
  const card = { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.card };

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 24 }}
      keyboardShouldPersistTaps="handled"
    >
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

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {JOURNEYS.map((item) => (
          <Pressable
            key={item.id}
            disabled={loading}
            onPress={() => choose(item)}
            style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: journey.id === item.id ? item.color : c.card }}
          >
            <Text style={{ color: journey.id === item.id ? "#FFFFFF" : c.text, fontWeight: "600" }}>{item.id}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {journey.needsSite && (
        <TextInput
          style={[card, { color: c.text, fontSize: 16 }]}
          value={site}
          onChangeText={setSite}
          editable={!loading}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          onSubmitEditing={start}
        />
      )}

      <Pressable onPress={start} disabled={loading} style={{ padding: 14, borderRadius: 12, alignItems: "center", backgroundColor: journey.color, opacity: loading ? 0.5 : 1 }}>
        <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>{loading ? "Looking up…" : `Send ${journey.id}`}</Text>
      </Pressable>
      {error !== "" && <Text style={{ color: c.muted }}>{error}</Text>}

      <View style={{ width, height: HEIGHT }}>
        <Svg width={width} height={HEIGHT}>
          {nodes.filter((n) => n !== "r").map((n) => (
            <Line key={n} x1={points.r[0]} y1={points.r[1]} x2={points[n][0]} y2={points[n][1]} stroke={c.line} strokeWidth={3} strokeDasharray={[6, 6]} />
          ))}
        </Svg>

        {nodes.map((n) => (
          <View key={n} style={{ position: "absolute", left: points[n][0] - 55, top: points[n][1] - 30, width: 110, alignItems: "center" }}>
            <View style={{ width: 60, height: 60, borderRadius: 30, borderWidth: 2, alignItems: "center", justifyContent: "center", backgroundColor: c.card, borderColor: hop && (hop.from === n || hop.to === n) ? journey.color : c.line }}>
              <Ionicons name={ICONS[n]} size={28} color={c.text} />
            </View>
            <Text style={{ color: c.muted, fontSize: 12 }}>{labels[n]}</Text>
          </View>
        ))}

        {hop && (
          <Animated.View
            style={{
              position: "absolute", left: points[hop.to][0] - 30, top: points[hop.to][1] - 30, width: 60, height: 60,
              borderRadius: 30, borderWidth: 3, borderColor: journey.color,
              opacity: pos.interpolate({ inputRange: [0, 0.8, 0.85, 1], outputRange: [0, 0, 1, 0] }),
              transform: [{ scale: pos.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 1.8] }) }],
            }}
          />
        )}

        {!done && [dot(0.12, 14, 0.25), dot(0.06, 22, 0.5), dot(0, 34, 1)]}
      </View>

      {hop && (
        <>
          <View style={[card, { borderColor: journey.color, gap: 4 }]}>
            <Text style={{ color: journey.color, fontWeight: "800" }}>{index + 1}/{journey.hops.length}  {hop.name}</Text>
            <Text style={{ color: c.text }}>{fill(hop.text)}</Text>
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {button(done ? "Replay" : playing ? "Pause" : "Play", () => {
              if (done) {
                setIndex(0);
                setDone(false);
              }
              setPlaying(done || !playing);
            })}
            {button(slow ? "Normal speed" : "Slow motion", () => setSlow(!slow))}
          </View>
          {journey.hops.slice(0, index + 1).map((h, i) => (
            <Pressable key={i} onPress={() => { setPlaying(false); setDone(false); setIndex(i); pos.setValue(1); }}>
              <Text style={{ color: i === index ? journey.color : c.muted }}>●  {h.name}</Text>
            </Pressable>
          ))}
        </>
      )}
    </ScrollView>
  );
}
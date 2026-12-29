import CopyRow, { mono } from "@/components/CopyRow";
import ShareButton from "@/components/ShareButton";
import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { ReactNode, useEffect, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Row = [string, string];

const EXAMPLES = ["google.com", "8.8.8.8", "1.1.1.1"];
const EVENTS: Record<string, string> = {
  registration: "Registered",
  expiration: "Expires",
  "last changed": "Last changed",
};

// The contact name is stored in the "fn" field of a vCard
const nameOf = (entity: any): string =>
  entity?.vcardArray?.[1]?.find((f: any) => f[0] === "fn")?.[3] ?? "";

function toRows(data: any): Row[] {
  const rows: Row[] = [];
  const add = (label: string, value?: string) => value && rows.push([label, value]);
  const withRole = (role: string) => data.entities?.find((e: any) => e.roles?.includes(role));

  add("Domain", data.ldhName);
  add("Network name", data.name);
  add("Range", data.startAddress && `${data.startAddress} - ${data.endAddress}`);
  add("Country", data.country);
  add("Registrar", nameOf(withRole("registrar")));
  add("Holder", nameOf(withRole("registrant")));
  for (const event of data.events ?? []) {
    add(EVENTS[event.eventAction], EVENTS[event.eventAction] && event.eventDate?.slice(0, 10));
  }
  add("Status", data.status?.join(", "));
  data.nameservers?.forEach((n: any, i: number) => add(`Name server ${i + 1}`, n.ldhName?.toLowerCase()));
  return rows;
}

// Rings that spread out around the globe while searching
function Radar({ active }: { active: boolean }) {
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
        <Ionicons name="globe-outline" size={32} color={c.bg} />
      </View>
    </View>
  );
}

// Slides and fades its content in
function Appear({ delay, children }: { delay: number; children: ReactNode }) {
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 350, delay, useNativeDriver: true }).start();
  }, [anim, delay]);
  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });
  return <Animated.View style={{ opacity: anim, transform: [{ translateX }] }}>{children}</Animated.View>;
}

export default function Whois() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ query?: string }>();
  const [query, setQuery] = useState(params.query ?? "google.com");
  const [rows, setRows] = useState<Row[]>([]);
  const [searched, setSearched] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Keep only the domain or address if a full URL is pasted
  const clean = (text: string) => text.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].replace(/^www\./, "");

  const search = async (text = query) => {
    const target = clean(text);
    if (!target || busy) return;
    setBusy(true);
    setRows([]);
    setMessage("");
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(target) || target.includes(":");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(`https://rdap.org/${isIp ? "ip" : "domain"}/${encodeURIComponent(target)}`, {
        signal: controller.signal,
        headers: { Accept: "application/rdap+json", "User-Agent": "NetKit/1.0 (student project)" },
      });
      if (response.status === 404) {
        setMessage("Nothing found. It may not be registered, or its extension may not support RDAP.");
      } else if (!response.ok) {
        setMessage(`The server answered with error ${response.status}. Try again later.`);
      } else {
        const found = toRows(await response.json());
        setSearched(target);
        setRows(found);
        if (!found.length) setMessage("The record has no public details.");
      }
    } catch {
      setMessage("The lookup failed. Check your connection and try again.");
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  };

  // Search right away when opened from My public IP
  useEffect(() => {
    if (params.query) search(params.query);
  }, [params.query]);

  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];
  const disabled = busy || !clean(query);

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{
          title: "WHOIS lookup",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/whois-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <Radar active={busy} />

      <View style={card}>
        <Text style={{ color: c.muted }}>Domain or IP address</Text>
        <TextInput
          style={[styles.input, { color: c.text, backgroundColor: c.bg, borderColor: c.line }]}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => search()}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <View style={styles.chips}>
          {EXAMPLES.map((example) => (
            <Pressable
              key={example}
              disabled={busy}
              onPress={() => { setQuery(example); search(example); }}
              style={[styles.chip, { borderColor: c.line }]}
            >
              <Text style={{ color: c.muted }}>{example}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => search()}
          disabled={disabled}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: c.accent, opacity: disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <Text style={{ color: c.bg, fontWeight: "700" }}>{busy ? "Searching…" : "Look up"}</Text>
        </Pressable>
      </View>

      {message !== "" && <Text style={{ color: c.muted }}>{message}</Text>}

      {rows.length > 0 && (
        <>
          <Text style={[styles.title, { color: c.text }]}>{searched}</Text>
          <View style={card}>
            {rows.map(([label, value], i) => (
              <Appear key={label} delay={i * 80}>
                <CopyRow label={label} value={value} />
              </Appear>
            ))}
          </View>
          <ShareButton message={[`WHOIS ${searched}`, ...rows.map(([label, value]) => `${label}: ${value}`)].join("\n")} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  radar: { height: 130, alignItems: "center", justifyContent: "center" },
  circle: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", borderWidth: 2 },
  card: { padding: 14, borderRadius: 6, borderWidth: 1, gap: 10 },
  input: { padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 16, fontFamily: mono },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, borderWidth: 1 },
  button: { padding: 14, borderRadius: 6, alignItems: "center" },
  title: { fontSize: 18, fontWeight: "700" },
});
import CopyRow, { mono } from "@/components/CopyRow";
import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { ReactNode, useEffect, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

type Row = [string, string];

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
      Animated.loop(
        Animated.timing(ring, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true })
      )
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
              styles.ring,
              {
                borderColor: c.accent,
                opacity: ring.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.8, 0] }),
                transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] }) }],
              },
            ]}
          />
        ))}
      <View style={[styles.globe, { backgroundColor: c.accent }]}>
        <Ionicons name="globe-outline" size={36} color={c.bg} />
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
  const [query, setQuery] = useState("google.com");
  const [rows, setRows] = useState<Row[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Keep only the domain or address if a full URL is pasted
  const target = query.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].replace(/^www\./, "");

  const search = async () => {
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

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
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

      <View>
        <Text style={{ color: c.muted }}>Domain or IP address</Text>
        <TextInput
          style={[styles.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }]}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => target && !busy && search()}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      </View>

      <Pressable
        onPress={search}
        disabled={busy || !target}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: c.accent, opacity: busy || !target ? 0.5 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] },
        ]}
      >
        <Text style={{ color: c.bg, fontWeight: "700" }}>{busy ? "Searching…" : "Look up"}</Text>
      </Pressable>

      {message !== "" && <Text style={{ color: c.muted }}>{message}</Text>}

      <View>
        {rows.map(([label, value], i) => (
          <Appear key={label} delay={i * 90}>
            <CopyRow label={label} value={value} />
          </Appear>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 16 },
  radar: { height: 170, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: 76, height: 76, borderRadius: 38, borderWidth: 2 },
  globe: { width: 76, height: 76, borderRadius: 38, alignItems: "center", justifyContent: "center" },
  input: { marginTop: 6, padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 16, fontFamily: mono },
  button: { padding: 16, borderRadius: 6, alignItems: "center" },
});
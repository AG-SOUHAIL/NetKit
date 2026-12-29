import { mono } from "@/components/CopyRow";
import ShareButton from "@/components/ShareButton";
import { useColors } from "@/constants/colors";
import { DnsRecord, lookup, lookupServer, RECORD_TYPES, RecordType } from "@/lib/dns";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router, Stack } from "expo-router";
import { ReactNode, useEffect, useState } from "react";
import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSetting } from "../../../hooks/useSetting";
import { wifiInfo } from "../../../modules/net-ping";

type Result = { title: string; records: DnsRecord[]; error: string; time: number };
type Verdict = { text: string; color: string; icon: keyof typeof Ionicons.glyphMap };

const typeName = (n: number) =>
  Object.entries(RECORD_TYPES).find(([, value]) => value === n)?.[0] ?? `Type ${n}`;

// Writes a value the same way for both servers, so they can be compared
function normal(r: DnsRecord) {
  const text = r.data.replace(/"/g, "").replace(/\.$/, "");
  if (r.type === 16) return text;
  if (r.type !== 28) return text.toLowerCase();
  const [head, tail] = text.split("::");
  const a = head ? head.split(":") : [];
  const b = tail ? tail.split(":") : [];
  return [...a, ...Array(8 - a.length - b.length).fill("0"), ...b].map((x) => parseInt(x, 16).toString(16)).join(":");
}

async function ask(title: string, query: () => Promise<DnsRecord[]>): Promise<Result> {
  const begin = Date.now();
  try {
    const records = await query();
    return { title, records, error: "", time: Date.now() - begin };
  } catch (e) {
    const error = e instanceof Error ? e.message : "The query failed.";
    return { title, records: [], error, time: Date.now() - begin };
  }
}

// Slides and fades its content in
function Appear({ delay, children }: { delay: number; children: ReactNode }) {
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 350, delay, useNativeDriver: true }).start();
  }, [anim, delay]);
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] });
  return <Animated.View style={{ opacity: anim, transform: [{ translateY }] }}>{children}</Animated.View>;
}

export default function Dns() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [recent, setRecent] = useSetting<string[]>("dnsRecent", []);
  const [domain, setDomain] = useState("google.com");
  const [server, setServer] = useState("");
  const [gateway, setGateway] = useState("");
  const [type, setType] = useState<RecordType>("A");
  const [results, setResults] = useState<Result[]>([]);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    wifiInfo().then((w) => setGateway(w.gateway ?? "")).catch(() => {});
  }, []);

  const clear = () => {
    setResults([]);
    setVerdict(null);
    setCopied("");
  };

  const search = async (text = domain) => {
    // Remove "https://" and anything after the domain
    const name = text.trim().replace(/^https?:\/\//i, "").split("/")[0].toLowerCase();
    const custom = server.trim();
    if (!name || loading) return;

    setLoading(true);
    clear();
    setRecent([name, ...recent.filter((d) => d !== name)].slice(0, 5));
    const jobs = [ask("Google (HTTPS)", () => lookup(name, type))];
    if (custom) jobs.unshift(ask(custom, () => lookupServer(custom, name, type)));
    const found = await Promise.all(jobs);
    setResults(found);

    if (found.length === 2) {
      const [mine, google] = found;
      const values = (r: Result) =>
        r.records.filter((x) => x.type === RECORD_TYPES[type]).map(normal).sort().join("|");
      setVerdict(
        mine.error || google.error
          ? { text: "One query failed, see below.", color: "#EF4444", icon: "close-circle" }
          : values(mine) === values(google)
            ? { text: "Both servers give the same answer.", color: "#22C55E", icon: "checkmark-circle" }
            : { text: "The answers differ. This can be normal (CDN, internal names) or a DNS problem.", color: "#F59E0B", icon: "alert-circle" }
      );
    }
    setLoading(false);
  };

  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];
  const input = [styles.input, { color: c.text, backgroundColor: c.bg, borderColor: c.line }];
  const slowest = Math.max(1, ...results.map((r) => r.time));
  const servers = [
    ["Google only", ""],
    ...(gateway ? [["Router", gateway]] : []),
    ["Cloudflare", "1.1.1.1"],
    ["Quad9", "9.9.9.9"],
  ];

  const chip = (label: string, active: boolean, onPress: () => void) => (
    <Pressable key={label} disabled={loading} onPress={onPress} style={[styles.chip, { borderColor: active ? c.accent : c.line, backgroundColor: active ? c.accent : "transparent" }]}>
      <Text style={{ color: active ? c.bg : c.text }}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{
          title: "DNS lookup",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/dns-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={card}>
        <Text style={[styles.title, { color: c.text }]}>Domain</Text>
        <TextInput style={input} value={domain} onChangeText={setDomain} placeholder="example.com" placeholderTextColor={c.muted} autoCapitalize="none" autoCorrect={false} keyboardType="url" onSubmitEditing={() => search()} />
        {recent.length > 0 && (
          <View style={styles.wrap}>
            {recent.map((d) => chip(d, false, () => { setDomain(d); search(d); }))}
          </View>
        )}
        <Text style={[styles.title, { color: c.text }]}>Record type</Text>
        <View style={styles.wrap}>
          {(Object.keys(RECORD_TYPES) as RecordType[]).map((t) => chip(t, type === t, () => { setType(t); clear(); }))}
        </View>
      </View>

      <View style={card}>
        <Text style={[styles.title, { color: c.text }]}>Compare with a server</Text>
        <View style={styles.wrap}>
          {servers.map(([label, ip]) => chip(label, server.trim() === ip, () => { setServer(ip); clear(); }))}
        </View>
        <TextInput style={input} value={server} onChangeText={(t) => { setServer(t); clear(); }} placeholder="Or type a server IP" placeholderTextColor={c.muted} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
      </View>

      <Pressable
        onPress={() => search()}
        disabled={loading}
        style={({ pressed }) => [styles.button, { backgroundColor: c.accent, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
      >
        {loading ? <ActivityIndicator color={c.bg} /> : <Text style={{ color: c.bg, fontWeight: "700" }}>Look up</Text>}
      </Pressable>

      {verdict && (
        <Appear delay={0}>
          <View style={[card, styles.row, { borderColor: verdict.color }]}>
            <Ionicons name={verdict.icon} size={28} color={verdict.color} />
            <Text style={{ color: c.text, fontWeight: "700", flex: 1 }}>{verdict.text}</Text>
          </View>
        </Appear>
      )}

      {results.map((result, n) => (
        <Appear key={result.title} delay={n * 150}>
          <View style={card}>
            <View style={styles.between}>
              <Text style={[styles.title, { color: c.text, flex: 1 }]}>{result.title}</Text>
              <Text style={{ color: c.muted }}>{result.time} ms</Text>
            </View>
            {results.length > 1 && (
              <View style={[styles.track, { backgroundColor: c.line }]}>
                <View style={[styles.track, { backgroundColor: c.accent, width: `${(result.time / slowest) * 100}%` }]} />
              </View>
            )}
            {result.error !== "" && <Text style={{ color: "#EF4444" }}>{result.error}</Text>}
            {!result.error && !result.records.length && <Text style={{ color: c.muted }}>No record of this type found.</Text>}
            {result.records.map((r, i) => {
              const key = `${result.title}-${i}`;
              return (
                <Pressable key={key} onPress={() => Clipboard.setStringAsync(r.data).then(() => setCopied(key))} style={[styles.record, { borderTopColor: c.line }]}>
                  <Text style={[styles.badge, { color: c.accent, borderColor: c.accent }]}>{typeName(r.type)}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontFamily: mono }}>{r.data}</Text>
                    <Text style={{ color: c.muted, fontSize: 12 }}>TTL {r.TTL} s</Text>
                  </View>
                  <Ionicons name={copied === key ? "checkmark" : "copy-outline"} size={18} color={c.muted} />
                </Pressable>
              );
            })}
          </View>
        </Appear>
      ))}

      {results.length > 0 && (
        <ShareButton
          message={results
            .map((r) => `${r.title} (${r.time} ms)\n${r.error || r.records.map((x) => `${typeName(x.type)} ${x.data}`).join("\n") || "No record"}`)
            .join("\n\n")}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  card: { padding: 14, borderRadius: 6, borderWidth: 1, gap: 10 },
  title: { fontSize: 16, fontWeight: "700" },
  input: { padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 16, fontFamily: mono },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 6, borderWidth: 1 },
  button: { padding: 14, borderRadius: 6, alignItems: "center" },
  row: { flexDirection: "row", alignItems: "center" },
  between: { flexDirection: "row", alignItems: "center", gap: 8 },
  track: { height: 6, borderRadius: 3 },
  record: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, paddingTop: 10 },
  badge: { minWidth: 56, textAlign: "center", fontSize: 12, fontWeight: "700", borderWidth: 1, borderRadius: 6, paddingVertical: 3 },
});
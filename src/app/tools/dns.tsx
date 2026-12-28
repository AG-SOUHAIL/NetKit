import { useColors } from "@/constants/colors";
import { DnsRecord, lookup, lookupServer, RECORD_TYPES, RecordType } from "@/lib/dns";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Result = { title: string; records: DnsRecord[]; error: string; time: number };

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

export default function Dns() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [domain, setDomain] = useState("google.com");
  const [server, setServer] = useState("");
  const [type, setType] = useState<RecordType>("A");
  const [results, setResults] = useState<Result[]>([]);
  const [verdict, setVerdict] = useState("");
  const [loading, setLoading] = useState(false);

  const clear = () => {
    setResults([]);
    setVerdict("");
  };

  const search = async () => {
    // Remove "https://" and anything after the domain
    const name = domain.trim().replace(/^https?:\/\//i, "").split("/")[0];
    const custom = server.trim();
    if (!name || loading) return;

    setLoading(true);
    clear();
    const jobs = [ask("Google", () => lookup(name, type))];
    if (custom) jobs.unshift(ask(custom, () => lookupServer(custom, name, type)));
    const found = await Promise.all(jobs);
    setResults(found);

    if (found.length === 2) {
      const [mine, google] = found;
      const values = (r: Result) =>
        r.records.filter((x) => x.type === RECORD_TYPES[type]).map(normal).sort().join("|");
      setVerdict(
        mine.error || google.error
          ? "One query failed, see below."
          : values(mine) === values(google)
            ? "Both servers give the same answer."
            : "The answers differ. This can be normal (CDN, internal names) or a DNS problem."
      );
    }
    setLoading(false);
  };

  const input = [styles.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }];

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

      <TextInput
        style={input}
        value={domain}
        onChangeText={setDomain}
        placeholder="example.com"
        placeholderTextColor={c.muted}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        onSubmitEditing={search}
      />
      <TextInput
        style={input}
        value={server}
        onChangeText={setServer}
        placeholder="DNS server to compare, e.g. 192.168.1.1"
        placeholderTextColor={c.muted}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        onSubmitEditing={search}
      />

      <View style={styles.types}>
        {(Object.keys(RECORD_TYPES) as RecordType[]).map((t) => (
          <Pressable
            key={t}
            disabled={loading}
            onPress={() => {
              setType(t);
              clear();
            }}
            style={[styles.chip, { backgroundColor: type === t ? c.accent : c.card }]}
          >
            <Text style={{ color: type === t ? c.bg : c.text }}>{t}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable onPress={search} disabled={loading} style={[styles.button, { backgroundColor: c.accent }]}>
        {loading ? <ActivityIndicator color={c.bg} /> : <Text style={{ color: c.bg, fontWeight: "700" }}>Look up</Text>}
      </Pressable>

      {verdict !== "" && <Text style={{ color: c.text, fontWeight: "700" }}>{verdict}</Text>}

      {results.map((result) => (
        <View key={result.title} style={{ gap: 8 }}>
          <Text style={{ color: c.muted }}>{result.title} · {result.time} ms</Text>
          {result.error !== "" && <Text style={{ color: c.muted }}>{result.error}</Text>}
          {!result.error && !result.records.length && <Text style={{ color: c.muted }}>No {type} record found.</Text>}
          {result.records.map((r, i) => (
            <View key={i} style={[styles.card, { backgroundColor: c.card, borderColor: c.line }]}>
              <Text selectable style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>{r.data}</Text>
              <Text style={{ color: c.muted }}>{typeName(r.type)}, TTL {r.TTL} s</Text>
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14 },
  input: { padding: 12, borderRadius: 12, borderWidth: 1, fontSize: 16 },
  types: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  button: { padding: 14, borderRadius: 12, alignItems: "center" },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 4 },
});
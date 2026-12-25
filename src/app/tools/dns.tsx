import { useColors } from "@/constants/colors";
import { DnsRecord, lookup, RECORD_TYPES, RecordType } from "@/lib/dns";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const typeName = (n: number) =>
  Object.entries(RECORD_TYPES).find(([, value]) => value === n)?.[0] ?? `Type ${n}`;

export default function Dns() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [domain, setDomain] = useState("google.com");
  const [type, setType] = useState<RecordType>("A");
  const [records, setRecords] = useState<DnsRecord[] | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const search = async () => {
    // Remove "https://" and anything after the domain
    const name = domain.trim().replace(/^https?:\/\//i, "").split("/")[0];
    if (!name || loading) return;

    setLoading(true);
    setRecords(null);
    setMessage("");
    try {
      const found = await lookup(name, type);
      setRecords(found);
      if (!found.length) setMessage(`No ${type} record found.`);
    } catch (error) {
      const text = error instanceof Error ? error.message : "";
      setMessage(text.startsWith("This") || text.startsWith("The") ? text : "Check your internet connection and try again.");
    }
    setLoading(false);
  };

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
        style={[styles.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }]}
        value={domain}
        onChangeText={setDomain}
        placeholder="example.com"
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
              setRecords(null);
              setMessage("");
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

      {message !== "" && <Text style={{ color: c.muted }}>{message}</Text>}

      {records?.map((r, i) => (
        <View key={i} style={[styles.card, { backgroundColor: c.card, borderColor: c.line }]}>
          <Text selectable style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>{r.data}</Text>
          <Text style={{ color: c.muted }}>{typeName(r.type)}, TTL {r.TTL} s</Text>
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
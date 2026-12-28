import { mono } from "@/components/CopyRow";
import { useColors } from "@/constants/colors";
import { PORTS } from "@/constants/ports";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const FILTERS = ["All", "TCP", "UDP", "Unencrypted"];
// Usually sent without encryption
const PLAIN = [20, 21, 23, 25, 69, 80, 110, 143, 161, 389, 514];

export default function Ports() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [copied, setCopied] = useState<number | null>(null);
  const q = query.trim().toLowerCase();

  // A number matches the start of the port, text matches the name or description
  const results = PORTS.filter(([port, name, transport, info]) => {
    const found = /^\d+$/.test(q) ? String(port).startsWith(q) : `${name} ${info}`.toLowerCase().includes(q);
    const kept = filter === "All" || (filter === "Unencrypted" ? PLAIN.includes(port) : transport.includes(filter));
    return found && kept;
  });

  const copy = async (port: number) => {
    await Clipboard.setStringAsync(String(port));
    setCopied(port);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          title: "Port numbers",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/ports-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={styles.top}>
        <TextInput
          style={[styles.search, { color: c.text, backgroundColor: c.card, borderColor: c.line }]}
          placeholder="Search a port or service"
          placeholderTextColor={c.muted}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <View style={styles.chips}>
          {FILTERS.map((name) => (
            <Pressable key={name} onPress={() => setFilter(name)} style={[styles.chip, { backgroundColor: filter === name ? c.accent : c.card }]}>
              <Text style={{ color: filter === name ? c.bg : c.text }}>{name}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={{ color: c.muted }}>{results.length} ports · tap to copy the number</Text>
      </View>

      <FlatList
        data={results}
        extraData={copied}
        keyExtractor={([port]) => String(port)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: insets.bottom + 24 }}
        ListEmptyComponent={<Text style={{ color: c.muted }}>No port in this list matches.</Text>}
        renderItem={({ item: [port, name, transport, info] }) => (
          <Pressable onPress={() => copy(port)} style={[styles.card, { backgroundColor: c.card, borderColor: c.line }]}>
            <Text style={[styles.port, { color: c.accent }]}>{port}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.name, { color: c.text }]}>{name}</Text>
              <Text style={{ color: c.muted }}>{info}</Text>
              {PLAIN.includes(port) && <Text style={styles.warning}>Usually unencrypted</Text>}
            </View>
            <Text style={{ color: copied === port ? c.accent : c.muted, fontSize: 12 }}>
              {copied === port ? "Copied" : transport}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 16, paddingTop: 16, gap: 10 },
  search: { padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
  card: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 6, borderWidth: 1 },
  port: { width: 60, fontSize: 17, fontFamily: mono },
  name: { fontSize: 16, fontWeight: "600" },
  warning: { color: "#EF4444", fontSize: 12 },
});
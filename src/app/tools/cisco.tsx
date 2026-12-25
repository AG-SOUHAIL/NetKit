import { COMMANDS } from "@/constants/cisco";
import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const FILTERS = ["All", ...new Set(COMMANDS.map(([category]) => category))];

export default function Cisco() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [copied, setCopied] = useState("");
  const q = query.trim().toLowerCase();

  const results = COMMANDS.filter(
    ([category, title, command]) =>
      (filter === "All" || category === filter) && `${title} ${command}`.toLowerCase().includes(q)
  );

  const copy = async (command: string) => {
    await Clipboard.setStringAsync(command);
    setCopied(command);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          title: "Cisco commands",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/cisco-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={styles.top}>
        <TextInput
          style={[styles.search, { color: c.text, backgroundColor: c.card, borderColor: c.line }]}
          placeholder="Search a command"
          placeholderTextColor={c.muted}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <View style={styles.chips}>
          {FILTERS.map((name) => (
            <Pressable
              key={name}
              onPress={() => setFilter(name)}
              style={[styles.chip, { backgroundColor: filter === name ? c.accent : c.card }]}
            >
              <Text style={{ color: filter === name ? c.bg : c.text }}>{name}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={results}
        extraData={copied}
        keyExtractor={([, , command]) => command}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: insets.bottom + 24 }}
        ListEmptyComponent={<Text style={{ color: c.muted }}>No command found.</Text>}
        renderItem={({ item: [, title, command, mode] }) => (
          <Pressable
            onPress={() => copy(command)}
            style={[styles.card, { backgroundColor: c.card, borderColor: c.line }]}
          >
            <Text style={{ color: c.muted }}>{title}</Text>
            <Text style={[styles.command, { color: c.text }]}>{command}</Text>
            <Text style={{ color: c.accent, fontSize: 12 }}>
              {copied === command ? "Copied" : `${mode} mode, tap to copy`}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 16, paddingTop: 16, gap: 10 },
  search: { padding: 12, borderRadius: 12, borderWidth: 1, fontSize: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 6 },
  command: { fontSize: 16, fontWeight: "600" },
});
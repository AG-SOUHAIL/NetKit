import { mono } from "@/components/CopyRow";
import { useColors } from "@/constants/colors";
import { PORTS } from "@/constants/ports";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Ports() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  // A number matches the start of the port, text matches the name or description
  const results = PORTS.filter(([port, name, , info]) =>
    /^\d+$/.test(q) ? String(port).startsWith(q) : `${name} ${info}`.toLowerCase().includes(q)
  );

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

      <TextInput
        style={[styles.search, { color: c.text, backgroundColor: c.card, borderColor: c.line }]}
        placeholder="Search a port or service"
        placeholderTextColor={c.muted}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />

      <FlatList
        data={results}
        keyExtractor={([port]) => String(port)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }}
        ListEmptyComponent={<Text style={{ color: c.muted }}>No port in this list matches.</Text>}
        renderItem={({ item: [port, name, transport, info] }) => (
          <View style={[styles.row, { borderBottomColor: c.line }]}>
            <Text style={[styles.port, { color: c.accent }]}>{port}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: c.text }]}>{name}</Text>
              <Text style={{ color: c.muted }}>{info}</Text>
            </View>
            <Text style={{ color: c.muted }}>{transport}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  search: { margin: 16, padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  port: { width: 56, fontSize: 17, fontFamily: mono },
  name: { fontSize: 16, fontWeight: "600" },
});
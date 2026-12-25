import NetworkCard from "@/components/NetworkCard";
import TipCard from "@/components/TipCard";
import ToolCard from "@/components/ToolCard";
import { useColors } from "@/constants/colors";
import { CATEGORIES, Tool, TOOLS } from "@/constants/tools";
import { Ionicons } from "@expo/vector-icons";
import { Href, router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStoredList } from "../../hooks/useStoredLists";

export default function Index() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [favorites, setFavorites] = useStoredList("favorites");
  const [recent, setRecent] = useStoredList("recent");

  const open = (tool: Tool) => {
    setRecent((old) => [tool.id, ...old.filter((id) => id !== tool.id)].slice(0, 3));
    router.push(tool.route as Href);
  };

  const toggle = (id: string) =>
    setFavorites((old) => (old.includes(id) ? old.filter((f) => f !== id) : [...old, id]));

  const search = query.trim().toLowerCase();
  const results = TOOLS.filter(
    (t) =>
      (category === "All" || t.category === category) &&
      `${t.name} ${t.description}`.toLowerCase().includes(search)
  ).sort((a, b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)));

  const recentTools = recent.flatMap((id) => TOOLS.filter((t) => t.id === id));
  const browsing = !search && category === "All"; // no filter active

  const header = (
    <View style={styles.header}>
      <Text style={[styles.title, { color: c.text }]}>NetKit</Text>
      <NetworkCard />

      <View style={styles.group}>
        <View style={[styles.search, { backgroundColor: c.card, borderColor: c.line }]}>
          <Ionicons name="search" size={18} color={c.muted} />
          <TextInput
            style={[styles.input, { color: c.text }]}
            placeholder="Search tools"
            placeholderTextColor={c.muted}
            value={query}
            onChangeText={setQuery}
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {CATEGORIES.map((name) => {
            const active = category === name;
            return (
              <Pressable
                key={name}
                onPress={() => setCategory(name)}
                style={[styles.chip, { backgroundColor: active ? c.accent : c.card }]}
              >
                <Text style={{ color: active ? c.bg : c.text }}>{name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {browsing && recentTools.length > 0 && (
        <View style={styles.group}>
          <Text style={[styles.heading, { color: c.text }]}>Recently used</Text>
          <View style={styles.recent}>
            {recentTools.map((t) => (
              <Pressable key={t.id} onPress={() => open(t)} style={styles.recentItem}>
                <Ionicons name={t.icon} size={22} color={c.accent} />
                <Text numberOfLines={1} style={[styles.recentName, { color: c.muted }]}>{t.name}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <Text style={[styles.heading, { color: c.text }]}>
        {browsing ? "All tools" : `Results (${results.length})`}
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="auto" />
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        numColumns={2}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 10, paddingBottom: insets.bottom + 24 }}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text style={[styles.empty, { color: c.muted }]}>No tool found.</Text>}
        ListFooterComponent={<View style={styles.footer}><TipCard /></View>}
        renderItem={({ item }) => (
          <View style={{ width: "50%" }}>
            <ToolCard
              tool={item}
              favorite={favorites.includes(item.id)}
              onPress={() => open(item)}
              onStar={() => toggle(item.id)}
            />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 6, paddingTop: 8, paddingBottom: 4, gap: 24 }, // space between sections
  group: { gap: 10 }, // space inside a section
  title: { fontSize: 32, fontWeight: "700" },
  search: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  input: { flex: 1, paddingVertical: 12, fontSize: 16 },
  chips: { gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  heading: { fontSize: 18, fontWeight: "700" },
  recent: { flexDirection: "row" },
  recentItem: { width: "33.33%", alignItems: "center", gap: 6 },
  recentName: { fontSize: 12 },
  empty: { padding: 6 },
  footer: { paddingHorizontal: 6, paddingTop: 20 },
});
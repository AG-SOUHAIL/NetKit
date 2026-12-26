import { useColors } from "@/constants/colors";
import { Tool } from "@/constants/tools";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = { tool: Tool; favorite: boolean; onPress: () => void; onStar: () => void };

export default function ToolCard({ tool, favorite, onPress, onStar }: Props) {
  const c = useColors();
  return (
    <View style={[styles.wrap, { borderBottomColor: c.line }]}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Ionicons name={tool.icon} size={22} color={c.accent} />
        <View style={styles.info}>
          <Text style={[styles.name, { color: c.text }]}>{tool.name}</Text>
          <Text style={[styles.description, { color: c.muted }]}>{tool.description}</Text>
        </View>
      </Pressable>
      <Pressable onPress={onStar} hitSlop={10} style={styles.star} accessibilityLabel="Toggle favorite">
        <Ionicons name={favorite ? "star" : "star-outline"} size={20} color={favorite ? "#F59E0B" : c.muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", marginHorizontal: 6, borderBottomWidth: 1 },
  row: { flex: 1, flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14 },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: "600" },
  description: { fontSize: 13 },
  star: { paddingLeft: 12, paddingVertical: 14 },
});
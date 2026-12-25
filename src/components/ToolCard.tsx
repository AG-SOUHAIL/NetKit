import { useColors } from "@/constants/colors";
import { Tool } from "@/constants/tools";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = { tool: Tool; favorite: boolean; onPress: () => void; onStar: () => void };

export default function ToolCard({ tool, favorite, onPress, onStar }: Props) {
  const c = useColors();
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.card, { backgroundColor: c.card, borderColor: c.line, opacity: pressed ? 0.6 : 1 }]}
      >
        <Ionicons name={tool.icon} size={28} color={c.accent} />
        <Text style={[styles.name, { color: c.text }]}>{tool.name}</Text>
        <Text style={{ color: c.muted, fontSize: 13 }}>{tool.description}</Text>
      </Pressable>
      <Pressable onPress={onStar} hitSlop={10} style={styles.star} accessibilityLabel="Toggle favorite">
        <Ionicons name={favorite ? "star" : "star-outline"} size={20} color={favorite ? "#F59E0B" : c.muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, margin: 6 },
  card: { flex: 1, padding: 16, borderRadius: 16, borderWidth: 1, gap: 6 },
  name: { fontSize: 16, fontWeight: "600", marginTop: 6 },
  star: { position: "absolute", top: 14, right: 14 },
});
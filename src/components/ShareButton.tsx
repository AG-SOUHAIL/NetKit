import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, Share, StyleSheet, Text } from "react-native";

export default function ShareButton({ message }: { message: string }) {
  const c = useColors();
  return (
    <Pressable
      onPress={() => Share.share({ message }).catch(() => {})}
      style={({ pressed }) => [styles.button, { backgroundColor: c.accent, opacity: pressed ? 0.6 : 1 }]}
    >
      <Ionicons name="share-outline" size={20} color={c.bg} />
      <Text style={{ color: c.bg, fontWeight: "700" }}>Share results</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, padding: 16, borderRadius: 6 },
});
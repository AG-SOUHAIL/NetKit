import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text } from "react-native";

export const mono = Platform.select({ ios: "Menlo", default: "monospace" });

export default function CopyRow({ label, value }: { label: string; value: string }) {
  const c = useColors();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1200);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await Clipboard.setStringAsync(value);
    setCopied(true);
  };

  return (
    <Pressable
      onPress={copy}
      style={({ pressed }) => [styles.row, { borderBottomColor: c.line, opacity: pressed ? 0.6 : 1 }]}
    >
      <Text style={{ color: c.muted }}>{label}</Text>
      <Text style={[styles.value, { color: copied ? c.accent : c.text }]}>{copied ? "Copied" : value}</Text>
      <Ionicons name={copied ? "checkmark" : "copy-outline"} size={16} color={copied ? c.accent : c.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  value: { flex: 1, textAlign: "right", fontFamily: mono, fontSize: 15 },
});
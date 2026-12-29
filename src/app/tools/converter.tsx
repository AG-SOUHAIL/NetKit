import { mono } from "@/components/CopyRow";
import ShareButton from "@/components/ShareButton";
import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BASES = [
  { label: "Decimal", base: 10, valid: /^[0-9]+$/ },
  { label: "Binary", base: 2, valid: /^[01]+$/ },
  { label: "Hexadecimal", base: 16, valid: /^[0-9a-f]+$/i },
  { label: "Octal", base: 8, valid: /^[0-7]+$/ },
];

// Values found in subnet masks
const QUICK = [0, 128, 192, 224, 240, 248, 252, 254, 255];

function Bit({ on, weight, onPress }: { on: boolean; weight: number; onPress: () => void }) {
  const c = useColors();
  const [scale] = useState(() => new Animated.Value(1));

  // A small bounce every time the bit changes
  useEffect(() => {
    scale.setValue(0.7);
    Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [on, scale]);

  return (
    <Pressable onPress={onPress} style={styles.bit} accessibilityLabel={`Bit ${weight}`}>
      <Animated.View style={[styles.box, { transform: [{ scale }], borderColor: on ? c.accent : c.line, backgroundColor: on ? c.accent : "transparent" }]}>
        <Text style={{ color: on ? c.bg : c.muted, fontSize: 18, fontFamily: mono }}>{on ? 1 : 0}</Text>
      </Animated.View>
      <Text style={{ color: c.muted, fontSize: 10 }}>{weight}</Text>
    </Pressable>
  );
}

export default function Converter() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  // Remember which field is being typed in, and its text
  const [input, setInput] = useState({ base: 10, text: "192" });
  const [copied, setCopied] = useState("");

  const source = BASES.find((b) => b.base === input.base)!;
  const clean = input.text.replace(/\s/g, "");
  const number = source.valid.test(clean) ? parseInt(clean, source.base) : NaN;
  const ok = Number.isSafeInteger(number);
  const format = (base: number) => number.toString(base).toUpperCase();

  // 8 bits, or 16 for bigger numbers
  const size = ok && number > 255 ? 16 : 8;
  const showBits = !ok || number <= 65535;
  const value = ok ? number : 0;
  const weights = Array.from({ length: size }, (_, i) => 2 ** (size - 1 - i));
  const active = weights.filter((w) => Math.floor(value / w) % 2 === 1);
  const toggle = (weight: number) =>
    setInput({ base: 10, text: String(active.includes(weight) ? value - weight : value + weight) });

  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{
          title: "Base converter",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/converter-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={card}>
        {BASES.map(({ label, base }) => {
          const text = input.base === base ? input.text : ok ? format(base) : "";
          const done = copied !== "" && copied === `${base}:${text}`;
          return (
            <View key={base}>
              <Text style={{ color: input.base === base ? c.accent : c.muted }}>{label}</Text>
              <View style={styles.field}>
                <TextInput
                  style={[styles.input, { color: c.text, backgroundColor: c.bg, borderColor: input.base === base ? c.accent : c.line }]}
                  value={text}
                  onChangeText={(t) => setInput({ base, text: t })}
                  keyboardType={base === 16 ? "default" : "number-pad"}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
                <Pressable
                  onPress={() => Clipboard.setStringAsync(text).then(() => setCopied(`${base}:${text}`))}
                  disabled={!text}
                  style={[styles.copy, { borderColor: c.line, opacity: text ? 1 : 0.4 }]}
                  accessibilityLabel={`Copy ${label}`}
                >
                  <Ionicons name={done ? "checkmark" : "copy-outline"} size={20} color={c.accent} />
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>

      {!ok && clean !== "" && (
        <Text style={{ color: "#EF4444" }}>That isn’t a valid {source.label.toLowerCase()} number, or it is too large.</Text>
      )}

      {showBits && (
        <View style={card}>
          <Text style={[styles.title, { color: c.text }]}>Tap the bits</Text>
          <View style={styles.bits}>
            {weights.map((w) => (
              <Bit key={w} weight={w} on={active.includes(w)} onPress={() => toggle(w)} />
            ))}
          </View>
          <Text style={{ color: c.muted, textAlign: "center" }}>
            {active.length ? `${active.join(" + ")} = ${value}` : "All bits are 0"}
          </Text>
        </View>
      )}

      <View style={styles.chips}>
        {QUICK.map((q) => (
          <Pressable key={q} onPress={() => setInput({ base: 10, text: String(q) })} style={[styles.chip, { borderColor: number === q ? c.accent : c.line }]}>
            <Text style={{ color: number === q ? c.accent : c.text }}>{q}</Text>
          </Pressable>
        ))}
      </View>

      {ok && <ShareButton message={BASES.map(({ label, base }) => `${label}: ${format(base)}`).join("\n")} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  card: { padding: 14, borderRadius: 6, borderWidth: 1, gap: 10 },
  title: { fontSize: 16, fontWeight: "700" },
  field: { flexDirection: "row", gap: 8, marginTop: 4 },
  input: { flex: 1, padding: 10, borderRadius: 6, borderWidth: 1, fontSize: 18, fontFamily: mono },
  copy: { width: 48, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  bits: { flexDirection: "row", flexWrap: "wrap" },
  bit: { width: "12.5%", alignItems: "center", gap: 4, paddingVertical: 4 },
  box: { width: 32, height: 40, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 6, borderWidth: 1 },
});
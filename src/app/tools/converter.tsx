import CopyRow, { mono } from "@/components/CopyRow";
import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// To add a base (octal for example), add one line here
const BASES = [
  { label: "Decimal", base: 10, valid: /^[0-9]+$/ },
  { label: "Binary", base: 2, valid: /^[01]+$/ },
  { label: "Hexadecimal", base: 16, valid: /^[0-9a-f]+$/i },
];

export default function Converter() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  // Remember which field is being typed in, and its text
  const [input, setInput] = useState({ base: 10, text: "192" });

  const source = BASES.find((b) => b.base === input.base)!;
  const clean = input.text.replace(/\s/g, "");
  const number = source.valid.test(clean) ? parseInt(clean, source.base) : NaN;
  const ok = Number.isSafeInteger(number);
  const format = (base: number) => number.toString(base).toUpperCase();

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

      {BASES.map(({ label, base }) => (
        <View key={base}>
          <Text style={{ color: c.muted }}>{label}</Text>
          <TextInput
            style={[styles.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }]}
            value={input.base === base ? input.text : ok ? format(base) : ""}
            onChangeText={(text) => setInput({ base, text })}
            keyboardType={base === 16 ? "default" : "number-pad"}
            autoCapitalize="characters"
            autoCorrect={false}
          />
        </View>
      ))}

      {ok ? (
        <View>
          {BASES.map(({ label, base }) => (
            <CopyRow key={base} label={label} value={format(base)} />
          ))}
        </View>
      ) : (
        clean !== "" && (
          <Text style={{ color: c.muted }}>That isn’t a valid {source.label.toLowerCase()} number, or it is too large.</Text>
        )
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16 },
  input: { marginTop: 6, padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 20, fontFamily: mono },
});
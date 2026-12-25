import { useColors } from "@/constants/colors";
import { Problem, PROBLEMS } from "@/constants/problems";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { Href, router, Stack } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Guide() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [solved, setSolved] = useState(false);
  const [copied, setCopied] = useState(false);

  const reset = (next: Problem | null) => {
    setProblem(next);
    setIndex(0);
    setFailed(false);
    setSolved(false);
    setCopied(false);
  };

  const nextStep = () => {
    setIndex(index + 1);
    setFailed(false);
    setCopied(false);
  };

  const step = problem?.steps[index];
  const results = PROBLEMS.filter((p) => p.title.toLowerCase().includes(query.trim().toLowerCase()));
  const card = { padding: 14, borderRadius: 16, borderWidth: 1, gap: 10, borderColor: c.line, backgroundColor: c.card };

  const button = (title: string, onPress: () => void, filled = true) => (
    <Pressable onPress={onPress} style={{ padding: 14, borderRadius: 12, alignItems: "center", backgroundColor: filled ? c.accent : c.card }}>
      <Text style={{ color: filled ? c.bg : c.accent, fontWeight: "700" }}>{title}</Text>
    </Pressable>
  );

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 24 }}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{
          title: "Troubleshooting",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/guide-help" as Href)} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      {!problem ? (
        <>
          <TextInput
            style={[card, { color: c.text }]}
            placeholder="Search a problem"
            placeholderTextColor={c.muted}
            value={query}
            onChangeText={setQuery}
          />
          {results.map((p) => (
            <Pressable key={p.title} onPress={() => reset(p)} style={card}>
              <Text style={{ color: c.text, fontSize: 16, fontWeight: "700" }}>{p.title}</Text>
              <Text style={{ color: c.muted }}>{p.steps.length} {p.steps.length === 1 ? "check" : "checks"}</Text>
            </Pressable>
          ))}
          {!results.length && <Text style={{ color: c.muted }}>No problem found.</Text>}
        </>
      ) : solved || !step ? (
        <>
          <View style={card}>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>{solved ? "Problem solved" : "No more checks"}</Text>
            <Text style={{ color: c.muted }}>
              {solved ? `Fixed at check ${index + 1}.` : "Note what you tested and ask your network administrator or provider."}
            </Text>
          </View>
          {button("Choose another problem", () => reset(null))}
        </>
      ) : (
        <>
          <Text style={{ color: c.muted }}>{problem.title}: check {index + 1} of {problem.steps.length}</Text>
          <View style={card}>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>{step.check}</Text>
            {step.command && (
              <Pressable onPress={() => Clipboard.setStringAsync(step.command!).then(() => setCopied(true))}>
                <Text style={{ color: c.text, fontFamily: "monospace" }}>{step.command}</Text>
                <Text style={{ color: c.accent, fontSize: 12 }}>{copied ? "Copied" : "Tap to copy"}</Text>
              </Pressable>
            )}
          </View>

          {failed ? (
            <>
              <View style={card}>
                <Text style={{ color: c.text, fontWeight: "700" }}>Try this</Text>
                <Text style={{ color: c.muted }}>{step.fix}</Text>
              </View>
              {button("That fixed it", () => setSolved(true))}
              {button("Still not working", nextStep, false)}
            </>
          ) : (
            <>
              {button("Yes, next check", nextStep)}
              {button("No", () => setFailed(true), false)}
            </>
          )}
          {button("Back to the list", () => reset(null), false)}
        </>
      )}
    </ScrollView>
  );
}
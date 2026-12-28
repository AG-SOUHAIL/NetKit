import { mono } from "@/components/CopyRow";
import ShareButton from "@/components/ShareButton";
import { useColors } from "@/constants/colors";
import { Problem, PROBLEMS } from "@/constants/problems";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { Href, router, Stack } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const FILTERS = ["All", "General", "Linux", "Cisco"];

const categoryOf = ({ title }: Problem) =>
  /Linux/.test(title) ? "Linux"
    : /Cisco|OSPF|ACL|NAT|Port security|Loop|EtherChannel/.test(title) ? "Cisco"
      : "General";

// App tools that help with a problem: [label, route]
const TOOL_FOR: Record<string, [string, string]> = {
  "No internet": ["Connection doctor", "/tools/doctor"],
  "Wi-Fi keeps dropping": ["Ping & trace", "/tools/ping"],
  "Slow connection": ["Speed test", "/tools/speed"],
  "One website fails": ["DNS lookup", "/tools/dns"],
  "Can't reach a local device": ["Network scanner", "/tools/scanner"],
  "Shared folder unreachable": ["Ping & trace", "/tools/ping"],
  "Printer unreachable": ["Network scanner", "/tools/scanner"],
  "Remote desktop fails": ["Ping & trace", "/tools/ping"],
  "SSH fails (Linux)": ["Ping & trace", "/tools/ping"],
};

export default function Guide() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]); // true = check passed
  const [failed, setFailed] = useState(false);
  const [solved, setSolved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");

  const index = answers.length;
  const step = problem?.steps[index];
  const tool = problem && TOOL_FOR[problem.title];
  const results = PROBLEMS.filter(
    (p) => (filter === "All" || categoryOf(p) === filter) && p.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  const reset = (next: Problem | null) => {
    setProblem(next);
    setAnswers([]);
    setFailed(false);
    setSolved(false);
    setCopied(false);
    setNote("");
  };

  const answer = (passed: boolean) => {
    setAnswers([...answers, passed]);
    setFailed(false);
    setCopied(false);
  };

  const back = () => {
    setSolved(false);
    setCopied(false);
    if (failed) return setFailed(false);
    setAnswers(answers.slice(0, -1));
  };

  const fixed = () => {
    answer(false);
    setSolved(true);
  };

  const report = () => {
    if (!problem) return "";
    return [
      `Troubleshooting: ${problem.title}`,
      new Date().toLocaleString(),
      ...(note.trim() ? [`Note: ${note.trim()}`] : []),
      "",
      ...answers.map((passed, i) => `${i + 1}. ${problem.steps[i].check} ${passed ? "Yes" : "No"}`),
      "",
      solved ? `Solved. Fix: ${problem.steps[index - 1].fix}` : "Not solved.",
    ].join("\n");
  };

  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];

  const button = (title: string, onPress: () => void, filled = true) => (
    <Pressable onPress={onPress} style={[styles.button, { borderColor: c.accent, backgroundColor: filled ? c.accent : "transparent" }]}>
      <Text style={{ color: filled ? c.bg : c.accent, fontWeight: "700" }}>{title}</Text>
    </Pressable>
  );

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}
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
          <View style={styles.chips}>
            {FILTERS.map((name) => (
              <Pressable key={name} onPress={() => setFilter(name)} style={[styles.chip, { backgroundColor: filter === name ? c.accent : c.card }]}>
                <Text style={{ color: filter === name ? c.bg : c.text }}>{name}</Text>
              </Pressable>
            ))}
          </View>
          {results.map((p) => (
            <Pressable key={p.title} onPress={() => reset(p)} style={[card, styles.item]}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.title, { color: c.text }]}>{p.title}</Text>
                <Text style={{ color: c.muted }}>
                  {categoryOf(p)} · {p.steps.length} {p.steps.length === 1 ? "check" : "checks"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.muted} />
            </Pressable>
          ))}
          {!results.length && <Text style={{ color: c.muted }}>No problem found.</Text>}
        </>
      ) : solved || !step ? (
        <>
          <View style={[card, { alignItems: "center" }]}>
            <Ionicons name={solved ? "checkmark-circle" : "alert-circle"} size={48} color={solved ? "#22C55E" : "#F59E0B"} />
            <Text style={[styles.question, { color: c.text }]}>{solved ? "Problem solved" : "No more checks"}</Text>
            <Text style={{ color: c.muted, textAlign: "center" }}>
              {solved ? `Fixed at check ${index}.` : "Share your report with your network administrator or provider."}
            </Text>
          </View>
          <TextInput
            style={[card, { color: c.text }]}
            placeholder="Add a note: site, device, IP…"
            placeholderTextColor={c.muted}
            value={note}
            onChangeText={setNote}
            multiline
          />
          <ShareButton message={report()} />
          {button("Previous check", back, false)}
          {button("Choose another problem", () => reset(null), false)}
        </>
      ) : (
        <>
          <Text style={[styles.title, { color: c.text }]}>{problem.title}</Text>
          <Text style={{ color: c.muted }}>Check {index + 1} of {problem.steps.length}</Text>
          <View style={[styles.track, { backgroundColor: c.line }]}>
            <View style={[styles.track, { backgroundColor: c.accent, width: `${((index + 1) / problem.steps.length) * 100}%` }]} />
          </View>

          <View style={card}>
            <Text style={[styles.question, { color: c.text }]}>{step.check}</Text>
            {step.command && (
              <Pressable
                onPress={() => Clipboard.setStringAsync(step.command!).then(() => setCopied(true))}
                style={[styles.command, { backgroundColor: c.bg, borderColor: c.line }]}
              >
                <Text style={{ color: c.text, fontFamily: mono, flex: 1 }}>{step.command}</Text>
                <Ionicons name={copied ? "checkmark" : "copy-outline"} size={18} color={c.accent} />
              </Pressable>
            )}
          </View>

          {failed ? (
            <>
              <View style={[card, { borderLeftWidth: 4, borderLeftColor: c.accent }]}>
                <Text style={[styles.title, { color: c.text }]}>Try this</Text>
                <Text style={{ color: c.muted, lineHeight: 20 }}>{step.fix}</Text>
              </View>
              {button("That fixed it", fixed)}
              {button("Still not working", () => answer(false), false)}
            </>
          ) : (
            <>
              {button("Yes, next check", () => answer(true))}
              {button("No", () => setFailed(true), false)}
            </>
          )}

          {tool && button(`Open ${tool[0]}`, () => router.push(tool[1] as Href), false)}

          <View style={styles.links}>
            {index > 0 || failed ? (
              <Pressable onPress={back} hitSlop={10}>
                <Text style={{ color: c.accent }}>Previous</Text>
              </Pressable>
            ) : <View />}
            <Pressable onPress={() => reset(null)} hitSlop={10}>
              <Text style={{ color: c.accent }}>All problems</Text>
            </Pressable>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  card: { padding: 14, borderRadius: 6, borderWidth: 1, gap: 10 },
  item: { flexDirection: "row", alignItems: "center" },
  title: { fontSize: 16, fontWeight: "700" },
  question: { fontSize: 18, fontWeight: "700" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
  track: { height: 8, borderRadius: 4 },
  command: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 6, borderWidth: 1 },
  button: { padding: 14, borderRadius: 6, borderWidth: 1, alignItems: "center" },
  links: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8 },
});
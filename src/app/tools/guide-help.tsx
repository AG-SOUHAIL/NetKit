import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";

const SECTIONS = [
  ["What it does", "It guides you through a network problem, one check at a time."],
  ["How to use it", "Pick a problem, run the check, then answer. Yes moves on. No shows what to try."],
  ["Commands", "Commands are for Windows or Cisco devices, not your phone. Replace the example addresses with yours."],
  ["Method", "Start close to your device and move outwards, changing one thing at a time."],
];

export default function GuideHelp() {
  const c = useColors();
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 20 }}>
      <Stack.Screen options={{ title: "How it works" }} />
      {SECTIONS.map(([title, body]) => (
        <View key={title} style={{ gap: 6 }}>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>{title}</Text>
          <Text style={{ color: c.muted, fontSize: 15, lineHeight: 22 }}>{body}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
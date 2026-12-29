import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";

const SECTIONS = [
  ["What it does", "It shows the public registration record of a domain or an IP address."],
  ["How to use it", "Type a domain or IP, or tap an example. Tap a detail to copy it, or share all results."],
  ["RDAP and WHOIS", "RDAP is the modern replacement for WHOIS. It returns structured data over HTTPS."],
  ["Missing details", "Owners' personal details are often hidden for privacy, and some country extensions don't offer RDAP."],
];

export default function WhoisHelp() {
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
import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";

const SECTIONS = [
  ["What it does", "It checks your connection, shows where it breaks and suggests what to try."],
  ["The checks", "1. Is the phone connected?\n2. Does it have a valid IP address?\n3. Does the router answer (Wi-Fi only)?\n4. Are public IP addresses reachable?\n5. Do websites load by name?"],
  ["The results", "Green: passed.\nOrange: warning, the check isn't conclusive.\nRed: problem found. Advice appears under the check."],
  ["Internet and DNS", "Both are tested together. If IP addresses work but names don't, suspect DNS."],
  ["Last check", "The date and result of your last check are kept on your phone."],
  ["Sharing", "The report includes your local IP and may include your router's IP."],
  ["Limits", "The router is detected with a TTL 1 ping, with a guess as backup. VPNs and firewalls can affect the results."],
];

export default function DoctorHelp() {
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
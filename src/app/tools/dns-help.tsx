import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";

const SECTIONS = [
  ["What DNS does", "It translates names such as google.com into the information machines need, such as IP addresses."],
  ["Record types", "A: IPv4 address.\nAAAA: IPv6 address.\nCNAME: alias of another name.\nMX: mail server.\nNS: authoritative name server.\nTXT: free text, often used for verification."],
  ["TTL", "Time to live: how many seconds a resolver may keep the answer in cache."],
  ["How this tool works", "It sends your query over HTTPS to Google Public DNS, so results may differ from your network's DNS server."],
];

export default function DnsHelp() {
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
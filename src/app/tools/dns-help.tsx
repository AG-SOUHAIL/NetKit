import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SECTIONS = [
  ["What DNS does", "It translates names such as google.com into the information machines need, such as IP addresses."],
  ["Record types", "A: IPv4 address.\nAAAA: IPv6 address.\nCNAME: alias of another name.\nMX: mail server.\nNS: authoritative name server.\nTXT: free text, often used for verification."],
  ["TTL", "Time to live: how many seconds a resolver may keep the answer in cache."],
  ["Comparing servers", "Pick your router or a public server, or type an IP. It is asked over TCP port 53, and Google over HTTPS, so the times aren't directly comparable."],
  ["Reading the verdict", "Different answers can be normal, for example with content delivery networks or internal names."],
  ["No answer", "The server may be unreachable, or it may only accept DNS over UDP."],
  ["Recent domains", "Your last five domains are kept on your phone."],
];

export default function DnsHelp() {
  const c = useColors();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: insets.bottom + 24 }}
    >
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
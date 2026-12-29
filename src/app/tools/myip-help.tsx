import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";

const SECTIONS = [
  ["Public and private IP", "The public IP is what websites see. A private IP, such as 192.168.x.x, only works inside your network. NAT on your router translates between them."],
  ["How to use it", "Tap the address or a detail to copy it. Use WHOIS this IP to see its registration, or share the results."],
  ["Why the location is approximate", "It comes from databases of IP ranges, not GPS. It may show your provider's city, or another one."],
  ["ASN", "An Autonomous System Number identifies a network on the Internet, such as your provider's."],
  ["VPN", "With a VPN on, you see the VPN server's IP and location."],
  ["Privacy", "This tool sends a request to ipwho.is, which sees your public IP. Think before sharing the results."],
];

export default function MyIpHelp() {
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
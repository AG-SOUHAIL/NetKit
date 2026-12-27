import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SECTIONS = [
  ["What it does", "It checks whether a host answers and how long it takes, using four attempts."],
  ["TCP ping and classic ping", "The ping command on a computer uses ICMP echo messages. This tool times a TCP connection to a port instead."],
  ["The port", "443 is HTTPS, 80 is HTTP, 53 is DNS and 22 is SSH. A refused connection still counts as a reply, because the host answered."],
  ["Reading the times", "Lower is faster. A big gap between the minimum and maximum suggests an unstable connection."],
  ["No reply", "The host may be off, unreachable or behind a firewall that silently drops the connection. A mistyped name gives the same result."],
];

export default function PingHelp() {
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
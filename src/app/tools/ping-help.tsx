import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SECTIONS = [
  ["What it does", "It checks whether a host answers, shows the path to it and tests TCP ports."],
  ["Ping", "Sends four ICMP echo requests, like the ping command on a computer. It shows the address that replied and the time."],
  ["Traceroute", "Sends pings with a growing TTL to reveal each router on the way. Hop times are measured by pinging each router directly, so they are approximate."],
  ["TCP port", "Tries a TCP connection to one port. \"open\" means a service accepted it, \"closed\" means the host refused it."],
  ["No reply or *", "The device may be off or unreachable, or it may ignore ping. A * in a traceroute isn't necessarily a fault."],
  ["Reading the times", "Lower is faster. Large differences between attempts suggest an unstable connection."],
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
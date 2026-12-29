import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SECTIONS = [
  ["What it does", "It checks whether a host answers, shows the path to it and tests TCP ports."],
  ["Ping", "Sends four ICMP echo requests and shows the address that replied and the time."],
  ["Traceroute", "Sends pings with a growing TTL to reveal each router on the way. Hop times are approximate."],
  ["Hop owners", "Your router and private addresses are recognized on your phone. Public addresses are looked up with rdap.org, which receives the address. The owner is who the address is registered to, not necessarily who runs or where the router is."],
  ["Neighbours", "Your neighbours' routers don't appear, because your traffic doesn't pass through them."],
  ["TCP port", "Tries a TCP connection to one port. \"open\" means a service accepted it, \"closed\" means the host refused it."],
  ["No reply or *", "The device may be off or unreachable, or it may ignore ping. A * in a traceroute isn't necessarily a fault."],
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
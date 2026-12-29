import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";

const SECTIONS = [
  ["What it does", "It animates the main messages of common network protocols."],
  ["How to use it", "Choose a protocol and send it. Play or pause, move step by step, change the speed, or tap a step in the list."],
  ["The devices", "Messages travel between your phone, the router, a DNS server and the other server. Only the devices involved are shown."],
  ["Simplified", "For web and ping journeys the IP lookup is real; the messages are a model and nothing else is sent. Many details, such as acknowledgements and Internet routers, are left out."],
];

export default function JourneyHelp() {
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
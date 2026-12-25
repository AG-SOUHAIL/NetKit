import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";

const SECTIONS = [
  ["Ping", "The time for a small request to reach the server and come back. Lower is better."],
  ["Download and upload", "Data is sent and timed: speed = bits transferred / seconds."],
  ["Bits and bytes", "Speeds are in megabits per second. Divide by 8 to get megabytes per second."],
  ["Why results vary", "Wi-Fi signal, other devices and the server all matter. This short test is an estimate."],
  ["Privacy", "The test connects to Cloudflare, which sees your IP address."],
  ["Data use", "A test can use a lot of data, more on fast connections. Be careful on mobile data."],
];

export default function SpeedHelp() {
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
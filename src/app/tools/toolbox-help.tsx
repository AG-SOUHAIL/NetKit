import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SECTIONS = [
  ["How to use it", "Tap a tile to choose a tool. Type a value or tap a preset. The button beside a value copies it."],
  ["Data units", "1 byte is 8 bits. Network speeds are in megabits (Mbps) and file sizes in megabytes (MB), so 100 Mbps is 12.5 MB/s. KB, MB and GB use 1000, while MiB uses 1024 × 1024."],
  ["CIDR / mask", "The prefix counts the 1 bits in the mask: /26 is 255.255.255.192. The wildcard mask is the inverse. The address count includes the network and broadcast addresses."],
  ["IP binary", "An IPv4 address has 32 bits in four groups of 8. The colored bits identify the network and the grey bits identify the host."],
  ["dBm / mW", "dBm is power compared with 1 mW: mW = 10^(dBm / 10). Adding 3 dB roughly doubles the power, and adding 10 dB multiplies it by 10."],
  ["Text encoder", "Text is stored as bytes, here using UTF-8. Hex and Base64 are two ways of writing those bytes. They are not encryption."],
  ["Transfer time", "Time = size × 8 / speed, with the size in MB and the speed in Mbps. Real transfers take longer because of protocol overhead and changing speeds."],
];

export default function ToolboxHelp() {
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
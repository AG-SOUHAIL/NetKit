import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";

const SECTIONS = [
  ["The bases", "Decimal uses 0 to 9, binary 0 and 1, octal 0 to 7, and hexadecimal 0 to 9 then A to F."],
  ["How to use it", "Type in any field and the others update. Use the button beside a field to copy its value. Tap a bit to flip it, or tap a quick value used in subnet masks."],
  ["Decimal to binary", "Use the weights 128, 64, 32, 16, 8, 4, 2, 1.\n192 = 128 + 64, so it is 11000000."],
  ["Binary to hexadecimal", "Group the bits by 4. Each group is one hex digit.\n1100 0000 is C0."],
  ["In networking", "IPv4 masks are easier to read in binary. MAC and IPv6 addresses are written in hexadecimal."],
];

export default function ConverterHelp() {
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
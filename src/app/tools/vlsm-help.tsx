import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";

const SECTIONS = [
  ["What VLSM is", "Variable Length Subnet Masking splits one network into subnets of different sizes, so fewer addresses are wasted."],
  ["Step 1: sort", "Order the needs from the largest to the smallest."],
  ["Step 2: size each block", "Take the smallest power of 2 that is at least hosts + 2. For 50 hosts it is 64, which is a /26."],
  ["Step 3: allocate", "Each subnet starts right after the previous one ends."],
  ["Example: 192.168.1.0/24", "50 hosts: 192.168.1.0/26\n20 hosts: 192.168.1.64/27\n10 hosts: 192.168.1.96/28"],
];

export default function VlsmHelp() {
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
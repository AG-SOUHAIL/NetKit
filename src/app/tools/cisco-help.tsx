import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";

const SECTIONS = [
  ["How to use it", "Search or filter, then tap a command to copy it. Replace the example names, addresses and passwords with yours."],
  ["User and privileged modes", "Router> is user mode. Type enable to reach Router#, the privileged mode."],
  ["Configuration modes", "configure terminal opens Router(config)#. From there you enter interface, VLAN or router settings."],
  ["Useful keys", "? lists the available commands, Tab completes a word, exit goes back one level and end returns to privileged mode."],
  ["ACL reminder", "An access list ends with a hidden deny all, so permit what must pass."],
];

export default function CiscoHelp() {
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
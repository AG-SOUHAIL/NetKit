import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SECTIONS = [
  ["What a port is", "An IP address identifies a machine. A port number identifies a service or application on it."],
  ["How to use it", "Search by number or name, filter the list and tap a port to copy its number."],
  ["The three ranges", "0 to 1023: well-known ports.\n1024 to 49151: registered ports.\n49152 to 65535: dynamic or private ports."],
  ["TCP and UDP", "TCP sets up a connection and checks delivery. UDP sends without a connection, with less overhead."],
  ["Unencrypted", "These services usually send data in clear text. Some can be secured with TLS or a newer version, such as SNMPv3."],
  ["Example", "Opening an HTTPS site, your device uses a temporary port and connects to port 443 on the server."],
];

export default function PortsHelp() {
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
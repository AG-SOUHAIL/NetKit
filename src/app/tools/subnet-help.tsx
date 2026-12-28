import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SECTIONS = [
  ["What it does", "From an IP address and a prefix, it finds the subnet the address belongs to and its range of hosts."],
  ["The prefix and mask", "/26 means the first 26 bits identify the network. The mask is 26 ones followed by 6 zeros: 255.255.255.192. Use − and + to change it."],
  ["Network and broadcast", "The network address is a bitwise AND between the IP and the mask. The broadcast address has all host bits set to 1."],
  ["Usable hosts", "2 to the power of the host bits, minus 2. /31 and /32 are exceptions."],
  ["Binary view", "Colored bits identify the network, grey bits identify the host."],
  ["Address type", "Private ranges are 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16. A 169.254 address usually means DHCP failed."],
  ["Membership check", "Another IP is in the subnet if it gives the same network address with the same prefix."],
  ["Example: 192.168.1.130/26", "Block size: 256 - 192 = 64.\n130 falls in the block 128 to 191.\nNetwork: 192.168.1.128\nBroadcast: 192.168.1.191\nHosts: 192.168.1.129 to 192.168.1.190 (62)"],
];

export default function SubnetHelp() {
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
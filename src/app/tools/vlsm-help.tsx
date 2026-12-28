import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SECTIONS = [
  ["What VLSM is", "Variable Length Subnet Masking splits one network into subnets of different sizes, so fewer addresses are wasted."],
  ["How to use it", "Enter the base network, then a name and host count for each subnet. Use Add subnet for more. The name is optional."],
  ["Reading the results", "The bar shows the space each subnet takes. Tap a subnet to see its mask, gateway, last host and broadcast."],
  ["How sizes are chosen", "Subnets are sorted from largest to smallest. Each gets the smallest power of 2 that is at least hosts + 2. For 50 hosts it is 64, which is a /26."],
  ["Cisco config", "It creates one router subinterface and DHCP pool per VLAN, and the VLANs on the switch. The first host is the gateway, so count it in your host number."],
  ["Before using it", "Check the interface name, DNS server and VLAN numbers. You still need to set the switch trunk and access ports. Test in a lab first."],
];

export default function VlsmHelp() {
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
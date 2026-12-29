import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SECTIONS = [
  ["What it does", "It finds devices in an address range and shows their IP address and open ports."],
  ["How to use it", "Tap Scan and confirm you have permission. The bar shows the progress, and Stop cancels the scan."],
  ["Range and router", "Leave the range empty to scan your own /24, or enter one from /22 to /32. Leave the router empty to detect it."],
  ["The summary", "Devices: how many were found.\nNew: addresses that weren't in the last completed scan of this range.\nRisks: devices with a risky port open."],
  ["Risky ports", "23 (Telnet) sends passwords without encryption.\n5555 (Android debugging) can let others control a device.\nNo warning doesn't mean a device is secure."],
  ["Site reports", "Name the site and save the results. Up to 20 reports are kept on your phone, and you can share or delete them. A report describes a network, so only share it with people who should see it."],
  ["Filters and details", "Show all devices, new ones or those with open ports. Tap a device to name it, copy its IP or scan more ports."],
  ["Limits", "Some devices ignore everything and stay invisible. MAC addresses aren't shown, and names follow IP addresses, which can change."],
  ["Use it responsibly", "Only scan networks you own or have permission to test."],
];

export default function ScannerHelp() {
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
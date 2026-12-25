import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SECTIONS = [
  ["What it does", "It finds devices on your Wi-Fi network and shows their IP address and open ports."],
  ["How to use it", "Tap Scan my network and confirm you have permission. The bar shows the progress, and Stop cancels the scan."],
  ["How it works", "It reads your phone's IP, assumes a /24 network, then tries TCP connections to addresses .1 to .254. A device that accepts or refuses a connection is detected."],
  ["The summary", "Devices: how many were found.\nNew: addresses that weren't in the last completed scan.\nRisks: devices with a risky port open."],
  ["Risky ports", "23 (Telnet) sends passwords without encryption.\n5555 (Android debugging) can let others control a device.\nNo warning doesn't mean a device is secure."],
  ["Labels and icons", "\"This phone\" is your address and \"Router (likely)\" is .1. Other types are guesses based on open ports."],
  ["Filters and details", "Show all devices, new ones or those with open ports. Tap a device to name it, copy its IP or scan more ports."],
  ["History", "Your last completed results stay on screen. Addresses missing since the previous scan are listed below. They may only be asleep."],
  ["Limits", "Some devices ignore connections and stay invisible. MAC addresses aren't shown, and names follow IP addresses, which can change."],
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
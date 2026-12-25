import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

const DELAY = 30000; // time each tip stays (ms)
const FADE = 600; // fade duration (ms)

// Add your own tips here
const TIPS = [
  "SSH uses port 22.",
  "DNS uses port 53.",
  "HTTP uses port 80, HTTPS uses 443.",
  "DHCP uses UDP ports 67 and 68.",
  "SMTP uses port 25.",
  "RDP uses port 3389.",
  "A /24 network has 254 usable hosts.",
  "A /26 network has 62 usable hosts.",
  "A /30 network has 2 usable hosts.",
  "127.0.0.1 is the loopback address.",
  "192.168.0.0/16 is a private range.",
  "10.0.0.0/8 is a private range.",
  "169.254.x.x usually means DHCP failed.",
  "A MAC address is 48 bits long.",
  "An IPv6 address is 128 bits long.",
  "Switches work mainly at OSI layer 2.",
  "Routers work at OSI layer 3.",
  "ARP maps an IPv4 address to a MAC address.",
  "TCP opens a connection with a 3-way handshake.",
  "VLAN IDs go from 1 to 4094.",
];

export default function TipCard() {
  const c = useColors();
  const [index, setIndex] = useState(() => Math.floor(Date.now() / 86400000) % TIPS.length);
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const animate = (toValue: number) =>
      Animated.timing(fade, { toValue, duration: FADE, useNativeDriver: true });

    const timer = setInterval(() => {
      animate(0).start(({ finished }) => {
        if (!finished) return;
        setIndex((i) => (i + 1) % TIPS.length);
        animate(1).start();
      });
    }, DELAY);

    return () => {
      clearInterval(timer);
      fade.stopAnimation();
    };
  }, [fade]);

  return (
    <View style={[styles.note, { borderColor: c.line }]}>
      <Ionicons name="bulb-outline" size={18} color={c.muted} />
      <Animated.Text style={[styles.text, { color: c.muted, opacity: fade }]} numberOfLines={2}>
        <Text style={[styles.label, { color: c.text }]}>Tip: </Text>
        {TIPS[index]}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 56,
    paddingHorizontal: 4,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  text: { flex: 1, fontSize: 14, lineHeight: 20 },
  label: { fontWeight: "600" },
});
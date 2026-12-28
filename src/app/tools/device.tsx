import { useColors } from "@/constants/colors";
import { scanPorts, service } from "@/lib/scanner";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function DeviceScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { ip } = useLocalSearchParams<{ ip: string }>();
  const [name, setName] = useState("");
  const [ports, setPorts] = useState<number[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem("deviceNames").then((v) => setName(v ? JSON.parse(v)[ip] ?? "" : ""));
  }, [ip]);

  const saveName = async (text: string) => {
    setName(text);
    const saved = await AsyncStorage.getItem("deviceNames");
    await AsyncStorage.setItem("deviceNames", JSON.stringify({ ...(saved ? JSON.parse(saved) : {}), [ip]: text }));
  };

  const scan = async () => {
    setBusy(true);
    setPorts(null);
    try {
      setPorts(await scanPorts(ip));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 24 }}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: ip }} />
      <TextInput
        style={{ padding: 12, borderRadius: 6, borderWidth: 1, color: c.text, borderColor: c.line, backgroundColor: c.card }}
        value={name}
        onChangeText={saveName}
        placeholder="Name this device"
        placeholderTextColor={c.muted}
      />
      <Pressable onPress={() => Clipboard.setStringAsync(ip).then(() => setCopied(true))}>
        <Text style={{ color: c.accent }}>{copied ? "IP copied" : "Copy IP"}</Text>
      </Pressable>
      <Pressable onPress={scan} disabled={busy} style={{ padding: 14, borderRadius: 6, alignItems: "center", backgroundColor: c.accent }}>
        <Text style={{ color: c.bg, fontWeight: "700" }}>{busy ? "Scanning ports…" : "Scan more ports"}</Text>
      </Pressable>
      {busy && (
        <View style={{ alignItems: "center", gap: 8 }}>
          <ActivityIndicator size="large" color={c.accent} />
          <Text style={{ color: c.muted }}>This can take a few seconds.</Text>
        </View>
      )}
      {ports && !ports.length && <Text style={{ color: c.muted }}>No open port found.</Text>}
      {ports?.map((p) => (
        <Text key={p} style={{ color: c.text, fontSize: 16 }}>{service(p)}</Text>
      ))}
    </ScrollView>
  );
}
import { useColors } from "@/constants/colors";
import { TOOLS } from "@/constants/tools";
import { Stack, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

export default function ToolScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tool = TOOLS.find((t) => t.id === id);

  return (
    <View style={{ flex: 1, padding: 16, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: tool?.name, headerStyle: { backgroundColor: c.bg }, headerTintColor: c.text }} />
      <Text style={{ color: c.muted }}>Coming soon.</Text>
    </View>
  );
}
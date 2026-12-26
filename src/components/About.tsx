import { useColors } from "@/constants/colors";
import Constants from "expo-constants";
import { Linking, Text, View } from "react-native";

const REPO = "https://github.com/YOUR_USERNAME/NetKit";

export default function About() {
  const c = useColors();
  return (
    <View style={{ paddingTop: 24, gap: 8 }}>
      <Text style={{ color: c.muted, fontSize: 13, fontWeight: "600" }}>About</Text>
      <Text style={{ color: c.text }}>NetKit {Constants.expoConfig?.version}</Text>
      <Text style={{ color: c.text }}>Made by Agouri Souhail</Text>
      <Text style={{ color: c.accent, paddingVertical: 8 }} onPress={() => Linking.openURL(REPO)}>
        View on GitHub
      </Text>
    </View>
  );
}
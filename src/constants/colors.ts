import { useColorScheme } from "react-native";

const light = { bg: "#F8FAFC", card: "#FFFFFF", text: "#0F172A", muted: "#64748B", line: "#E2E8F0", accent: "#2563EB" };
const dark: typeof light = { bg: "#0F172A", card: "#1E293B", text: "#F1F5F9", muted: "#94A3B8", line: "#334155", accent: "#60A5FA" };

export function useColors() {
  return useColorScheme() === "dark" ? dark : light;
}
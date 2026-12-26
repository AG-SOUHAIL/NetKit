import { useColorScheme } from "react-native";

const light = { bg: "#E9E7E2", card: "#F2F0EB", text: "#1C1917", muted: "#57534E", line: "#CFCBC3", accent: "#0F766E" };
const dark: typeof light = { bg: "#111312", card: "#1A1D1C", text: "#F2F4F3", muted: "#9CA5A1", line: "#2C312F", accent: "#2DD4BF" };

export function useColors() {
  return useColorScheme() === "dark" ? dark : light;
}
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Appearance } from "react-native";

export type Theme = "system" | "light" | "dark";

const apply = (theme: Theme) =>
  Appearance.setColorScheme(theme === "system" ? "unspecified" : theme);

export async function getTheme(): Promise<Theme> {
  const saved = await AsyncStorage.getItem("theme").catch(() => null);
  return saved === "light" || saved === "dark" ? saved : "system";
}

export function saveTheme(theme: Theme) {
  apply(theme);
  AsyncStorage.setItem("theme", theme).catch(() => {});
}

export const loadTheme = () => getTheme().then(apply);
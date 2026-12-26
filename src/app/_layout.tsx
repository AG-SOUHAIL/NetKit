import { useColors } from "@/constants/colors";
import { Stack } from "expo-router";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { loadTheme } from "../lib/theme";

export default function Layout() {
  const c = useColors();

  useEffect(() => {
    loadTheme();
  }, []);

  // Color of the window behind all screens
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg);
  }, [c.bg]);

  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: c.bg }, // behind each screen
        headerStyle: { backgroundColor: c.bg },
        headerTintColor: c.text,
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
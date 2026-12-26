import About from "@/components/About";
import { useColors } from "@/constants/colors";
import { CATEGORIES } from "@/constants/tools";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack } from "expo-router";
import { ReactNode, useEffect, useState } from "react";
import { Alert, Animated, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useSetting } from "../../hooks/useSetting";
import { getTheme, saveTheme, Theme } from "../lib/theme";

const THEMES: [Theme, string, keyof typeof Ionicons.glyphMap][] = [
  ["system", "System", "phone-portrait-outline"],
  ["light", "Light", "sunny-outline"],
  ["dark", "Dark", "moon-outline"],
];

// Slides and fades its content in
function Appear({ delay, children }: { delay: number; children: ReactNode }) {
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 400, delay, useNativeDriver: true }).start();
  }, [anim, delay]);
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  return <Animated.View style={{ opacity: anim, transform: [{ translateY }] }}>{children}</Animated.View>;
}

// Shrinks when touched and bounces back
function Bounce({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  const [scale] = useState(() => new Animated.Value(1));
  const spring = (toValue: number) =>
    Animated.spring(scale, { toValue, friction: 4, useNativeDriver: true }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => spring(0.92)} onPressOut={() => spring(1)}>
      <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
    </Pressable>
  );
}

export default function Settings() {
  const c = useColors();
  const [theme, setTheme] = useState<Theme>("system");
  const [width, setWidth] = useState(0);
  const [slide] = useState(() => new Animated.Value(0));
  const [defaultCategory, setDefaultCategory] = useSetting<string>("defaultCategory", "All");
  const [showTip, setShowTip] = useSetting("showTip", true);
  const [showRecent, setShowRecent] = useSetting("showRecent", true);
  const [warnData, setWarnData] = useSetting("warnData", true);

  useEffect(() => {
    getTheme().then(setTheme);
  }, []);

  const index = THEMES.findIndex(([value]) => value === theme);
  const segment = Math.max(width - 8, 0) / THEMES.length;

  useEffect(() => {
    Animated.spring(slide, { toValue: index * segment, friction: 7, useNativeDriver: true }).start();
  }, [index, segment, slide]);

  const choose = (value: Theme) => {
    setTheme(value);
    saveTheme(value);
  };

  const clear = (key: string, label: string) =>
    Alert.alert(`Clear ${label}?`, "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: () => AsyncStorage.removeItem(key).catch(() => {}) },
    ]);

  const box = [styles.box, { backgroundColor: c.card, borderColor: c.line }];
  const heading = [styles.heading, { color: c.muted }];

  const toggle = (icon: keyof typeof Ionicons.glyphMap, label: string, value: boolean, onChange: (next: boolean) => void) => (
    <View style={styles.row}>
      <Ionicons name={icon} size={20} color={value ? c.accent : c.muted} />
      <Text style={[styles.text, { color: c.text }]}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.accent }} />
    </View>
  );

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: "Settings" }} />

      <Appear delay={0}>
        <Text style={heading}>Theme</Text>
        <View style={[box, styles.segments]} onLayout={(e) => setWidth(e.nativeEvent.layout.width - 2)}>
          <Animated.View
            style={[styles.pill, { width: segment, backgroundColor: c.accent, transform: [{ translateX: slide }] }]}
          />
          {THEMES.map(([value, label, icon]) => (
            <Pressable key={value} onPress={() => choose(value)} style={styles.segment}>
              <Ionicons name={icon} size={22} color={theme === value ? c.bg : c.muted} />
              <Text style={{ color: theme === value ? c.bg : c.text }}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </Appear>

      <Appear delay={80}>
        <Text style={heading}>Home screen</Text>
        <View style={box}>
          {toggle("bulb-outline", "Show tip", showTip, setShowTip)}
          {toggle("time-outline", "Show recent tools", showRecent, setShowRecent)}
        </View>
      </Appear>

      <Appear delay={160}>
        <Text style={heading}>Default category</Text>
        <View style={styles.chips}>
          {CATEGORIES.map((name) => {
            const active = defaultCategory === name;
            return (
              <Bounce key={name} onPress={() => setDefaultCategory(name)}>
                <View style={[styles.chip, { backgroundColor: active ? c.accent : c.card, borderColor: c.line }]}>
                  <Text style={{ color: active ? c.bg : c.text }}>{name}</Text>
                </View>
              </Bounce>
            );
          })}
        </View>
      </Appear>

      <Appear delay={240}>
        <Text style={heading}>Speed test</Text>
        <View style={box}>{toggle("cellular-outline", "Warn on mobile data", warnData, setWarnData)}</View>
      </Appear>

      <Appear delay={320}>
        <Text style={heading}>Data</Text>
        <View style={{ gap: 8 }}>
          {[["favorites", "favorites"], ["recent", "recent tools"]].map(([key, label]) => (
            <Bounce key={key} onPress={() => clear(key, label)}>
              <View style={[box, styles.row]}>
                <Ionicons name="trash-outline" size={20} color={c.muted} />
                <Text style={[styles.text, { color: c.text }]}>Clear {label}</Text>
              </View>
            </Bounce>
          ))}
        </View>
      </Appear>

      <Appear delay={400}>
        <About />
      </Appear>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48 },
  heading: { fontSize: 13, fontWeight: "600", paddingTop: 20, paddingBottom: 8 },
  box: { borderWidth: 1, borderRadius: 6 },
  segments: { flexDirection: "row", padding: 4 },
  pill: { position: "absolute", top: 4, bottom: 4, left: 4, borderRadius: 4 },
  segment: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, paddingHorizontal: 12 },
  text: { flex: 1, fontSize: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 6, borderWidth: 1 },
});
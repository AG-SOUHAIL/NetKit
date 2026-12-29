import { mono } from "@/components/CopyRow";
import ShareButton from "@/components/ShareButton";
import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router, Stack } from "expo-router";
import { ReactNode, useEffect, useState } from "react";
import { Animated, KeyboardTypeOptions, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MODES = [
  ["Data units", "server"],
  ["CIDR / mask", "git-network"],
  ["IP binary", "code-slash"],
  ["dBm / mW", "wifi"],
  ["Text encoder", "text"],
  ["Transfer time", "time"],
] as const;
const SOURCES = ["Text", "Hex", "Base64"];

const toNumber = (t: string) => (t.trim() === "" ? NaN : Number(t.replace(",", ".")));
const nice = (n: number) => String(Number(n.toPrecision(6)));
const octets = (bits: string) => [0, 8, 16, 24].map((i) => bits.slice(i, i + 8));
const dotted = (bits: string) => octets(bits).map((o) => parseInt(o, 2)).join(".");
const hexOf = (b: number) => b.toString(16).padStart(2, "0").toUpperCase();

function parseIp(text: string) {
  const parts = text.trim().split(".");
  if (parts.length !== 4 || !parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)) return null;
  return parts.map((p) => Number(p).toString(2).padStart(8, "0")).join("");
}

// Accepts "26", "/26" or "255.255.255.192"
function parsePrefix(text: string) {
  const t = text.trim().replace(/^\//, "");
  if (/^\d{1,2}$/.test(t)) return Number(t) <= 32 ? Number(t) : null;
  const bits = parseIp(t);
  return bits && /^1*0*$/.test(bits) ? bits.split("1").length - 1 : null;
}

function toBytes(text: string, source: string) {
  try {
    if (source === "Hex") {
      const hex = text.replace(/\s/g, "");
      if (!/^([0-9a-f]{2})*$/i.test(hex)) return null;
      return (hex.match(/../g) ?? []).map((h) => parseInt(h, 16));
    }
    if (source === "Base64") return Array.from(atob(text.trim()), (ch) => ch.charCodeAt(0));
    return (encodeURIComponent(text).match(/%..|./g) ?? []).map((p) =>
      p.length === 3 ? parseInt(p.slice(1), 16) : p.charCodeAt(0)
    );
  } catch {
    return null;
  }
}

function fromBytes(bytes: number[]) {
  try {
    return decodeURIComponent(bytes.map((b) => "%" + hexOf(b)).join(""));
  } catch {
    return "(not readable text)";
  }
}

function duration(seconds: number) {
  if (seconds < 60) return `${seconds.toFixed(1)} s`;
  const t = Math.round(seconds);
  return `${Math.floor(t / 3600)} h ${Math.floor((t % 3600) / 60)} min ${t % 60} s`;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const c = useColors();
  const [copied, setCopied] = useState("");
  const done = copied !== "" && copied === value;
  return (
    <Pressable
      onPress={() => Clipboard.setStringAsync(value).then(() => setCopied(value))}
      disabled={!value}
      style={[styles.copy, { borderColor: c.line, opacity: value ? 1 : 0.4 }]}
      accessibilityLabel={`Copy ${label}`}
    >
      <Ionicons name={done ? "checkmark" : "copy-outline"} size={20} color={c.accent} />
    </Pressable>
  );
}

type FieldProps = { label: string; value: string; onChange: (t: string) => void; keyboard?: KeyboardTypeOptions };

function Field({ label, value, onChange, keyboard = "default" }: FieldProps) {
  const c = useColors();
  return (
    <View>
      <Text style={{ color: c.muted }}>{label}</Text>
      <View style={styles.field}>
        <TextInput
          style={[styles.input, { color: c.text, backgroundColor: c.bg, borderColor: c.line }]}
          value={value}
          onChangeText={onChange}
          keyboardType={keyboard}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <CopyButton value={value} label={label} />
      </View>
    </View>
  );
}

// Fades and slides in when the tool changes
function Appear({ children }: { children: ReactNode }) {
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  }, [anim]);
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  return <Animated.View style={{ gap: 12, opacity: anim, transform: [{ translateY }] }}>{children}</Animated.View>;
}

export default function Toolbox() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<string>("Data units");
  const [size, setSize] = useState("700");
  const [speed, setSpeed] = useState("100");
  const [mask, setMask] = useState("26");
  const [ip, setIp] = useState("192.168.1.130");
  const [prefix, setPrefix] = useState("26");
  const [power, setPower] = useState({ unit: "dBm", text: "20" });
  const [source, setSource] = useState("Text");
  const [text, setText] = useState("NetKit");

  const mb = toNumber(size);
  const mbps = toNumber(speed);
  const level = toNumber(power.text);
  const rows: [string, string][] = [];
  let other = ""; // the second dBm / mW field

  if (mode === "Data units") {
    if (mb >= 0) rows.push(["KB", nice(mb * 1000)], ["GB", nice(mb / 1000)], ["MiB", nice((mb * 1e6) / 1048576)]);
    if (mbps >= 0) rows.push(["Speed in MB/s", nice(mbps / 8)]);
  } else if (mode === "CIDR / mask") {
    const p = parsePrefix(mask);
    if (p !== null) {
      const bits = "1".repeat(p).padEnd(32, "0");
      const wildcard = "0".repeat(p).padEnd(32, "1");
      rows.push(["Prefix", `/${p}`], ["Mask", dotted(bits)], ["Wildcard", dotted(wildcard)], ["Addresses", String(2 ** (32 - p))]);
    }
  } else if (mode === "dBm / mW") {
    if (power.unit === "dBm" && Number.isFinite(level)) other = nice(10 ** (level / 10));
    if (power.unit === "mW" && level > 0) other = nice(10 * Math.log10(level));
  } else if (mode === "Text encoder") {
    const bytes = toBytes(text, source);
    if (bytes && bytes.length) {
      if (source !== "Text") rows.push(["Text", fromBytes(bytes)]);
      rows.push(["Bytes", bytes.join(" ")]);
      if (source !== "Hex") rows.push(["Hex", bytes.map(hexOf).join(" ")]);
      if (source !== "Base64") rows.push(["Base64", btoa(String.fromCharCode(...bytes))]);
    }
  } else if (mode === "Transfer time") {
    if (mb >= 0 && mbps > 0) rows.push(["Duration", duration((mb * 8) / mbps)]);
  }

  const ipBits = parseIp(ip);
  const ipPrefix = parsePrefix(prefix);
  const card = [styles.card, { backgroundColor: c.card, borderColor: c.line }];

  const chips = (values: string[], active: string, pick: (v: string) => void, suffix = "") => (
    <View style={styles.chips}>
      {values.map((v) => (
        <Pressable key={v} onPress={() => pick(v)} style={[styles.chip, { borderColor: active === v ? c.accent : c.line }]}>
          <Text style={{ color: active === v ? c.accent : c.text }}>{v}{suffix}</Text>
        </Pressable>
      ))}
    </View>
  );

  const invalid = mode === "dBm / mW" ? !other : mode !== "IP binary" && rows.length === 0;

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{
          title: "Unit toolbox",
          headerRight: () => (
            <Pressable onPress={() => router.push("/tools/toolbox-help")} hitSlop={10} accessibilityLabel="How it works">
              <Ionicons name="help-circle-outline" size={26} color={c.accent} />
            </Pressable>
          ),
        }}
      />

      <View style={styles.grid}>
        {MODES.map(([name, icon]) => (
          <Pressable
            key={name}
            onPress={() => setMode(name)}
            style={[styles.tile, { backgroundColor: mode === name ? c.accent : c.card, borderColor: c.line }]}
          >
            <Ionicons name={icon} size={22} color={mode === name ? c.bg : c.accent} />
            <Text style={{ color: mode === name ? c.bg : c.text, fontSize: 12, textAlign: "center" }}>{name}</Text>
          </Pressable>
        ))}
      </View>

      <Appear key={mode}>
        <View style={card}>
          {(mode === "Data units" || mode === "Transfer time") && (
            <>
              <Field label="Size in MB" value={size} onChange={setSize} keyboard="decimal-pad" />
              {chips(["100", "700", "4700", "25000"], size, setSize, " MB")}
              <Field label="Speed in Mbps" value={speed} onChange={setSpeed} keyboard="decimal-pad" />
              {chips(["10", "100", "300", "1000"], speed, setSpeed, " Mbps")}
            </>
          )}

          {mode === "CIDR / mask" && (
            <>
              <Field label="Prefix or mask" value={mask} onChange={setMask} />
              {chips(["8", "16", "24", "26", "30"], mask, setMask)}
            </>
          )}

          {mode === "IP binary" && (
            <>
              <Field label="IP address" value={ip} onChange={(t) => setIp(t.replace(/,/g, "."))} keyboard="decimal-pad" />
              <Field label="Prefix or mask" value={prefix} onChange={setPrefix} />
            </>
          )}

          {mode === "dBm / mW" && (
            <>
              {["dBm", "mW"].map((unit) => (
                <Field
                  key={unit}
                  label={unit}
                  value={power.unit === unit ? power.text : other}
                  onChange={(t) => setPower({ unit, text: t })}
                  keyboard={Platform.OS === "ios" ? "numbers-and-punctuation" : "numeric"}
                />
              ))}
              {chips(["-70", "-50", "0", "20"], power.unit === "dBm" ? power.text : "", (v) => setPower({ unit: "dBm", text: v }), " dBm")}
            </>
          )}

          {mode === "Text encoder" && (
            <>
              <Text style={{ color: c.muted }}>Input type</Text>
              {chips(SOURCES, source, setSource)}
              <Field label={`Input (${source})`} value={text} onChange={setText} />
            </>
          )}
        </View>

        {rows.length > 0 && (
          <View style={card}>
            {rows.map(([label, value]) => (
              <View key={label} style={[styles.result, { borderBottomColor: c.line }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.muted }}>{label}</Text>
                  <Text selectable style={{ color: c.text, fontSize: 18, fontFamily: mono }}>{value}</Text>
                </View>
                <CopyButton value={value} label={label} />
              </View>
            ))}
          </View>
        )}

        {mode === "IP binary" &&
          (ipBits && ipPrefix !== null ? (
            <View style={card}>
              {octets(ipBits).map((octet, i) => {
                const network = Math.max(0, Math.min(8, ipPrefix - i * 8));
                return (
                  <Text key={i} style={[styles.bits, { color: c.muted }]}>
                    <Text style={{ color: c.accent, fontWeight: "700" }}>{octet.slice(0, network)}</Text>
                    {octet.slice(network)}  {parseInt(octet, 2)}
                  </Text>
                );
              })}
              <Text style={{ color: c.muted }}>Colored bits: network part. Grey bits: host part.</Text>
            </View>
          ) : (
            <Text style={{ color: c.muted }}>Enter a valid IP address and prefix.</Text>
          ))}

        {invalid && <Text style={{ color: "#EF4444" }}>Enter a valid value.</Text>}
        {rows.length > 0 && <ShareButton message={rows.map(([label, value]) => `${label}: ${value}`).join("\n")} />}
      </Appear>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 },
  tile: { width: "32%", alignItems: "center", gap: 6, paddingVertical: 12, borderRadius: 6, borderWidth: 1 },
  card: { padding: 14, borderRadius: 6, borderWidth: 1, gap: 10 },
  field: { flexDirection: "row", gap: 8, marginTop: 4 },
  input: { flex: 1, padding: 10, borderRadius: 6, borderWidth: 1, fontSize: 18, fontFamily: mono },
  copy: { width: 48, minHeight: 48, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 6, borderWidth: 1 },
  result: { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 8, borderBottomWidth: 1 },
  bits: { fontFamily: mono, fontSize: 18 },
});
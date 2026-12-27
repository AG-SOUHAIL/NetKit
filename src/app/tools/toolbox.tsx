import CopyRow, { mono } from "@/components/CopyRow";
import { useColors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { KeyboardTypeOptions, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

const MODES = ["Data units", "CIDR / mask", "IP binary", "dBm / mW", "Text encoder", "Transfer time"];
const SOURCES = ["Text", "Hex", "Base64"];

const toNumber = (t: string) => (t.trim() === "" ? NaN : Number(t.replace(",", ".")));
const nice = (n: number) => String(Number(n.toPrecision(6)));
const octets = (bits: string) => [0, 8, 16, 24].map((i) => bits.slice(i, i + 8));
const dotted = (bits: string) => octets(bits).map((o) => parseInt(o, 2)).join(".");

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

const hexOf = (b: number) => b.toString(16).padStart(2, "0").toUpperCase();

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

type FieldProps = { label: string; value: string; onChange: (t: string) => void; keyboard?: KeyboardTypeOptions };

function Field({ label, value, onChange, keyboard = "default" }: FieldProps) {
  const c = useColors();
  return (
    <View>
      <Text style={{ color: c.muted }}>{label}</Text>
      <TextInput
        style={[styles.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }]}
        value={value}
        onChangeText={onChange}
        keyboardType={keyboard}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );
}

function Chips({ names, active, onPick }: { names: string[]; active: string; onPick: (n: string) => void }) {
  const c = useColors();
  return (
    <View style={styles.chips}>
      {names.map((n) => (
        <Pressable key={n} onPress={() => onPick(n)} style={[styles.chip, { backgroundColor: active === n ? c.accent : c.card }]}>
          <Text style={{ color: active === n ? c.bg : c.text }}>{n}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function Toolbox() {
  const c = useColors();
  const [mode, setMode] = useState(MODES[0]);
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
  const rows: [string, string][] = [];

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
    const n = toNumber(power.text);
    if (power.unit === "dBm" && Number.isFinite(n)) rows.push(["mW", nice(10 ** (n / 10))]);
    if (power.unit === "mW" && n > 0) rows.push(["dBm", nice(10 * Math.log10(n))]);
  } else if (mode === "Text encoder") {
    const bytes = toBytes(text, source);
    if (bytes && bytes.length) {
      if (source !== "Text") rows.push(["Text", fromBytes(bytes)]);
      rows.push(
        ["Bytes", bytes.join(" ")],
        ["Hex", bytes.map(hexOf).join(" ")],
        ["Base64", btoa(String.fromCharCode(...bytes))]
      );
    }
  } else if (mode === "Transfer time") {
    if (mb >= 0 && mbps > 0) rows.push(["Duration", duration((mb * 8) / mbps)]);
  }

  const ipBits = parseIp(ip);
  const ipPrefix = parsePrefix(prefix);

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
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
      <Chips names={MODES} active={mode} onPick={setMode} />

      {(mode === "Data units" || mode === "Transfer time") && (
        <>
          <Field label="Size in MB" value={size} onChange={setSize} keyboard="decimal-pad" />
          <Field label="Speed in Mbps" value={speed} onChange={setSpeed} keyboard="decimal-pad" />
        </>
      )}

      {mode === "CIDR / mask" && <Field label="Prefix or mask" value={mask} onChange={setMask} />}

      {mode === "IP binary" && (
        <>
          <Field label="IP address" value={ip} onChange={(t) => setIp(t.replace(/,/g, "."))} keyboard="decimal-pad" />
          <Field label="Prefix or mask" value={prefix} onChange={setPrefix} />
          {ipBits && ipPrefix !== null ? (
            <View style={{ gap: 8 }}>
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
          )}
        </>
      )}

      {mode === "dBm / mW" &&
        ["dBm", "mW"].map((unit) => (
          <Field
            key={unit}
            label={unit}
            value={power.unit === unit ? power.text : rows[0]?.[1] ?? ""}
            onChange={(t) => setPower({ unit, text: t })}
            keyboard={Platform.OS === "ios" ? "numbers-and-punctuation" : "numeric"}
          />
        ))}

      {mode === "Text encoder" && (
        <>
          <Chips names={SOURCES} active={source} onPick={setSource} />
          <Field label={`Input (${source})`} value={text} onChange={setText} />
        </>
      )}

      <View>
        {rows.map(([label, value]) => (
          <CopyRow key={label} label={label} value={value} />
        ))}
      </View>
      {mode !== "IP binary" && rows.length === 0 && <Text style={{ color: c.muted }}>Enter a valid value.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
  input: { marginTop: 6, padding: 12, borderRadius: 6, borderWidth: 1, fontSize: 18, fontFamily: mono },
  bits: { fontFamily: mono, fontSize: 18 },
});
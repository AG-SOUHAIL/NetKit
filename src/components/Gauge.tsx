import { useColors } from "@/constants/colors";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

const MAX = 1000; // top of the scale in Mbps

type Props = { value: number; label: string; size: number };

export default function Gauge({ value, label, size }: Props) {
  const c = useColors();
  const current = useRef(0);
  const [shown, setShown] = useState(0);

  // Glide from the old value to the new one
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const gap = value - current.current;
      current.current = Math.abs(gap) < 0.1 ? value : current.current + gap * 0.15;
      setShown(current.current);
      if (current.current !== value) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  const stroke = size * 0.08;
  const radius = (size - stroke) / 2;
  const circle = 2 * Math.PI * radius;
  const arc = circle * 0.75; // 270 degrees
  const fraction = Math.min(Math.log10(1 + shown) / Math.log10(1 + MAX), 1);
  const common = {
    cx: size / 2,
    cy: size / 2,
    r: radius,
    strokeWidth: stroke,
    strokeLinecap: "round" as const,
    fill: "none",
  };

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: "135deg" }] }}>
        <Circle {...common} stroke={c.line} strokeDasharray={[arc, circle]} />
        {shown > 0 && (
          <Circle {...common} stroke={c.accent} strokeDasharray={[arc * fraction, circle]} />
        )}
      </Svg>
      <View style={styles.center}>
        <Text style={{ color: c.text, fontSize: size * 0.18, fontWeight: "800" }}>
          {shown > 0 ? shown.toFixed(1) : "-"}
        </Text>
        <Text style={{ color: c.muted, fontSize: Math.max(size * 0.07, 11) }}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
  },
});
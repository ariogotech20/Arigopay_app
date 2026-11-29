import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { C } from "../theme";

// A modern "tech" backdrop: dark base + soft brand glows + a faint dot grid.
// Wrap a screen's content with <Backdrop> … </Backdrop>.
export default function Backdrop({ children, dots = true }) {
  const grid = useMemo(() => {
    if (!dots) return [];
    const cols = 9, rows = 18, out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      out.push({ key: `${r}-${c}`, left: `${(c / (cols - 1)) * 100}%`, top: `${(r / (rows - 1)) * 100}%` });
    }
    return out;
  }, [dots]);

  return (
    <View style={styles.base}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {grid.map((d) => (
          <View key={d.key} style={[styles.dot, { left: d.left, top: d.top }]} />
        ))}
        <LinearGradient colors={["rgba(22,103,224,0.20)", "rgba(22,103,224,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={[styles.glow, { top: -110, left: -80 }]} />
        <LinearGradient colors={["rgba(22,103,224,0.20)", "rgba(22,103,224,0)"]} start={{ x: 1, y: 1 }} end={{ x: 0, y: 0 }}
          style={[styles.glow, { bottom: -120, right: -90 }]} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flex: 1, backgroundColor: C.ink },
  dot: { position: "absolute", width: 3, height: 3, borderRadius: 2, marginLeft: -1.5, marginTop: -1.5, backgroundColor: "rgba(255,255,255,0.05)" },
  glow: { position: "absolute", width: 320, height: 320, borderRadius: 200 },
});

import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { C } from "../theme";

// User-facing "network strength" line, shown under the network selector on the
// Airtime / Data screens. `info` is { rate, status, total } from the API.
export const STATUS_META = {
  good:    { color: C.mint,   label: "Working well" },
  fair:    { color: "#E29400", label: "Slower than usual" },
  poor:    { color: C.rose,   label: "Having issues right now" },
  unknown: { color: C.muted,  label: "Operational" },
};

export default function NetworkHealth({ name, info }) {
  const m = STATUS_META[info?.status || "unknown"] || STATUS_META.unknown;
  const pct = info?.rate != null ? ` · ${info.rate}% success (24h)` : "";
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: m.color }]} />
      <Text style={styles.text}>
        {name} network: <Text style={{ color: m.color, fontWeight: "700" }}>{m.label}</Text>{pct}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { color: C.muted, fontSize: 12 },
});

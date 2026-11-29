import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";

// Zenith-style row: outlined rounded-square icon + title + subtitle + chevron.
export default function ListRow({ icon, title, subtitle, onPress, danger, last, right }) {
  const tint = danger ? C.rose : C.e1;
  return (
    <Pressable onPress={onPress} style={[styles.row, last && { borderBottomWidth: 0 }]}>
      <View style={[styles.icon, { borderColor: danger ? "rgba(255,107,139,0.35)" : C.line }]}>
        <Ionicons name={icon} size={19} color={tint} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.title, danger && { color: C.rose }]} numberOfLines={1}>{title}</Text>
        {!!subtitle && <Text style={styles.sub} numberOfLines={2}>{subtitle}</Text>}
      </View>
      {right !== undefined ? right : <Ionicons name="chevron-forward" size={18} color={C.muted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: C.line },
  icon: { width: 44, height: 44, borderRadius: 13, backgroundColor: C.ink2, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 15, fontWeight: "600" },
  sub: { color: C.muted, fontSize: 12, marginTop: 2, lineHeight: 16 },
});

import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../../theme";

// Reusable 4-dot PIN entry. Calls onComplete(pin) at 4 digits.
export default function PinPad({ value, setValue, onComplete, showBio, onBio }) {
  const press = (k) => {
    if (k === "del") return setValue(value.slice(0, -1));
    if (value.length >= 4) return;
    const next = value + k;
    setValue(next);
    if (next.length === 4 && onComplete) setTimeout(() => onComplete(next), 120);
  };
  const keys = ["1","2","3","4","5","6","7","8","9", showBio ? "bio" : "", "0", "del"];
  return (
    <View>
      <View style={styles.dots}>
        {[0,1,2,3].map((i) => (
          <View key={i} style={[styles.dot, i < value.length && styles.dotOn]} />
        ))}
      </View>
      <View style={styles.grid}>
        {keys.map((k, idx) => {
          if (k === "") return <View key={idx} style={styles.key} />;
          if (k === "bio") return (
            <Pressable key={idx} style={styles.key} onPress={onBio}>
              <Ionicons name="finger-print" size={26} color={C.muted} />
            </Pressable>
          );
          if (k === "del") return (
            <Pressable key={idx} style={styles.key} onPress={() => press("del")}>
              <Ionicons name="backspace-outline" size={24} color={C.muted} />
            </Pressable>
          );
          return (
            <Pressable key={idx} onPress={() => press(k)}
              style={({ pressed }) => [styles.key, styles.keyFill, pressed && styles.keyPressed]}>
              <Text style={styles.keyText}>{k}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  dots: { flexDirection: "row", justifyContent: "center", gap: 16, marginVertical: 22 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: "rgba(255,255,255,0.14)" },
  dotOn: { backgroundColor: C.e1 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  key: { width: "31%", height: 60, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  keyFill: { backgroundColor: "rgba(255,255,255,0.04)", borderWidth: 1, borderColor: C.line },
  keyPressed: { transform: [{ scale: 0.96 }], backgroundColor: "rgba(255,255,255,0.09)" },
  keyText: { color: C.text, fontSize: 24, fontWeight: "600" },
});

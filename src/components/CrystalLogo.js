import React from "react";
import { View, Image, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

// A clean, light logo tile — soft white card with a faint brand ring and a
// gentle shadow, so the logo reads crisply on the bright theme. (Replaces the
// old dark frosted-glass tile.)
export default function CrystalLogo({ size = 120, logoScale = 0.6, style }) {
  const radius = size * 0.28;
  const ls = size * logoScale;
  return (
    <View style={[{ borderRadius: radius, shadowColor: "#1667E0", shadowOpacity: 0.16, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 }, style]}>
      <View style={[styles.tile, { width: size, height: size, borderRadius: radius }]}>
        <LinearGradient colors={["#FFFFFF", "#EAF1FC"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={styles.center}>
          <Image source={require("../../assets/logo.png")} style={{ width: ls, height: ls }} resizeMode="contain" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { overflow: "hidden", borderWidth: 1, borderColor: "rgba(22,103,224,0.16)", backgroundColor: "#fff" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});

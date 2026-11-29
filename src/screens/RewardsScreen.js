import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C, SHADOW } from "../theme";

// Rewards tab — cashback programme. Placeholder until the rewards backend is
// built; copy is honest ("coming soon") so users aren't misled.
export default function RewardsScreen() {
  const perks = [
    { icon: "cash-outline", title: "Cashback on bills", sub: "Earn back on selected bills & airtime" },
    { icon: "people-outline", title: "Refer & earn", sub: "Invite friends, get rewarded" },
    { icon: "ribbon-outline", title: "Loyalty tiers", sub: "Unlock more as you transact" },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Rewards</Text>
        <Text style={styles.subtitle}>Earn while you transact.</Text>

        <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <Ionicons name="gift" size={40} color="#fff" />
          <Text style={styles.heroH}>Cashback is coming soon</Text>
          <Text style={styles.heroS}>Start transacting now. Your rewards will be waiting when it launches.</Text>
        </LinearGradient>

        <Text style={styles.section}>What you'll get</Text>
        <View style={styles.card}>
          {perks.map((p, i) => (
            <View key={p.title} style={[styles.row, i === perks.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={styles.rowIcon}><Ionicons name={p.icon} size={19} color={C.e1} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowT}>{p.title}</Text>
                <Text style={styles.rowS}>{p.sub}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: C.text, fontSize: 26, fontWeight: "800", letterSpacing: -0.4 },
  subtitle: { color: C.muted, fontSize: 14, marginTop: 6, marginBottom: 20 },
  hero: { borderRadius: 22, padding: 24, alignItems: "flex-start", gap: 8 },
  heroH: { color: "#fff", fontSize: 19, fontWeight: "800", marginTop: 6 },
  heroS: { color: "rgba(255,255,255,0.88)", fontSize: 13, lineHeight: 19 },
  section: { color: C.text, fontSize: 16, fontWeight: "800", marginTop: 26, marginBottom: 12 },
  card: { backgroundColor: C.ink2, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, ...SHADOW },
  row: { flexDirection: "row", alignItems: "center", gap: 13, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: C.line },
  rowIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" },
  rowT: { color: C.text, fontSize: 14.5, fontWeight: "700" },
  rowS: { color: C.muted, fontSize: 12, marginTop: 2 },
});

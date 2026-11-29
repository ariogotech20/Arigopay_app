import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, StyleSheet, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C, SHADOW, SERVICE } from "../../theme";

// Payments hub — matches the prototype: search, Quick Services grid, More Services.
export default function ServicesHub({ navigation }) {
  const [q, setQ] = useState("");

  const soon = (name) => Alert.alert(name, "Coming soon.");

  const quick = [
    { icon: "phone-portrait", label: "Airtime", c: SERVICE.blue, on: () => navigation.navigate("Airtime") },
    { icon: "wifi", label: "Data", c: SERVICE.sky, on: () => navigation.navigate("Data") },
    { icon: "flash", label: "Electricity", c: SERVICE.amber, on: () => navigation.navigate("Bills") },
    { icon: "tv", label: "Cable TV", c: SERVICE.purple, on: () => navigation.navigate("Bills") },
    { icon: "football", label: "Betting", c: SERVICE.orange, on: () => navigation.navigate("Bills") },
    { icon: "globe", label: "Internet", c: SERVICE.blue, on: () => navigation.navigate("Bills") },
    { icon: "school", label: "Education", c: SERVICE.purple, on: () => navigation.navigate("Bills") },
    { icon: "document-text", label: "Other Bills", c: SERVICE.sky, on: () => navigation.navigate("Bills") },
  ];

  const more = [
    { icon: "paper-plane", title: "Transfer", sub: "Send money to anyone, anytime", on: () => navigation.navigate("Transfer") },
    { icon: "people", title: "Bulk Payment", sub: "Pay multiple people at once", on: () => soon("Bulk Payment") },
    { icon: "storefront", title: "Merchant Payment", sub: "Pay for goods and services", on: () => soon("Merchant Payment") },
    { icon: "phone-portrait", title: "Mobile Money", sub: "Top up and more", on: () => soon("Mobile Money") },
  ];

  const ql = q.trim().toLowerCase();
  const shownQuick = ql ? quick.filter((s) => s.label.toLowerCase().includes(ql)) : quick;
  const shownMore = ql ? more.filter((s) => s.title.toLowerCase().includes(ql)) : more;

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 28 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Payments</Text>
        <Text style={styles.sub}>Bills, airtime, data and more, all in one place.</Text>

        <View style={styles.search}>
          <Ionicons name="search" size={18} color={C.muted} />
          <TextInput style={styles.searchInput} value={q} onChangeText={setQ} placeholder="Search for a service" placeholderTextColor={C.muted} />
          {!!q && <Pressable onPress={() => setQ("")} hitSlop={8}><Ionicons name="close-circle" size={18} color={C.muted} /></Pressable>}
        </View>

        {shownQuick.length > 0 && (
          <>
            <Text style={styles.section}>Quick Services</Text>
            <View style={styles.grid}>
              {shownQuick.map((s) => (
                <Pressable key={s.label} style={styles.tile} onPress={s.on}>
                  <View style={[styles.tileIcon, { backgroundColor: s.c.bg }]}><Ionicons name={s.icon} size={23} color={s.c.fg} /></View>
                  <Text style={styles.tileLabel}>{s.label}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        {shownMore.length > 0 && (
          <>
            <Text style={styles.section}>More Services</Text>
            <View style={styles.listCard}>
              {shownMore.map((m, i) => (
                <Pressable key={m.title} style={[styles.row, i === shownMore.length - 1 && { borderBottomWidth: 0 }]} onPress={m.on}>
                  <View style={styles.rowIcon}><Ionicons name={m.icon} size={19} color={C.e1} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowT}>{m.title}</Text>
                    <Text style={styles.rowS}>{m.sub}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={C.muted} />
                </Pressable>
              ))}
            </View>
          </>
        )}

        {shownQuick.length === 0 && shownMore.length === 0 && (
          <Text style={styles.empty}>No service matches “{q}”.</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: C.text, fontSize: 26, fontWeight: "800", letterSpacing: -0.4 },
  sub: { color: C.muted, fontSize: 14, marginTop: 6, lineHeight: 20 },
  search: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 13, marginTop: 18, ...SHADOW },
  searchInput: { flex: 1, color: C.text, fontSize: 15, padding: 0 },
  section: { color: C.text, fontSize: 16, fontWeight: "800", marginTop: 26, marginBottom: 14, letterSpacing: -0.2 },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 20 },
  tile: { width: "25%", alignItems: "center", gap: 8 },
  tileIcon: { width: 58, height: 58, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  tileLabel: { color: C.text, fontSize: 11.5, fontWeight: "600", textAlign: "center" },
  listCard: { backgroundColor: C.ink2, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, ...SHADOW },
  row: { flexDirection: "row", alignItems: "center", gap: 13, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: C.line },
  rowIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" },
  rowT: { color: C.text, fontSize: 14.5, fontWeight: "700" },
  rowS: { color: C.muted, fontSize: 12, marginTop: 2 },
  empty: { color: C.muted, fontSize: 14, textAlign: "center", marginTop: 40 },
});

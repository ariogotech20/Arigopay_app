import React, { useState, useMemo } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Modal, FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { STATUS_META } from "./NetworkHealth";

// Most-used banks/wallets — matched by name so codes stay correct.
const POPULAR = ["opay", "palmpay", "moniepoint", "kuda", "guaranty trust", "access bank", "first bank of nigeria", "united bank for africa", "zenith bank"];

export default function BankPickerSheet({ visible, banks, onSelect, onClose, status = {} }) {
  const insets = useSafeAreaInsets();
  const [showAll, setShowAll] = useState(false);
  const [search, setSearch] = useState("");

  const popular = useMemo(() => {
    const out = [];
    for (const key of POPULAR) {
      const hit = banks.find((b) => String(b.name || "").toLowerCase().includes(key));
      if (hit && !out.some((x) => x.code === hit.code)) out.push({ name: hit.name, code: hit.code });
    }
    return out;
  }, [banks]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return s ? banks.filter((b) => String(b.name || "").toLowerCase().includes(s)) : banks;
  }, [banks, search]);

  const close = () => { setShowAll(false); setSearch(""); onClose(); };
  const pick = (b) => { setShowAll(false); setSearch(""); onSelect({ name: b.name, code: b.code }); };

  const Row = ({ item }) => {
    const st = status[item.code];
    // Only surface a health dot when the bank has a known reading (good/fair/poor).
    const show = st && st.status && st.status !== "unknown";
    const m = show ? (STATUS_META[st.status] || STATUS_META.unknown) : null;
    return (
      <Pressable style={styles.bankRow} onPress={() => pick(item)}>
        <View style={styles.bankIcon}><Ionicons name="business" size={17} color={C.muted} /></View>
        <Text style={styles.bankName} numberOfLines={1}>{item.name}</Text>
        {show && (
          <View style={styles.statusChip}>
            <View style={[styles.statusDot, { backgroundColor: m.color }]} />
            <Text style={[styles.statusT, { color: m.color }]}>{m.label}</Text>
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={close}>
      <View style={styles.wrap}>
        <View style={styles.card}>
          <View style={styles.head}>
            <View>
              <Text style={styles.title}>Destination Bank</Text>
              <Text style={styles.sub}>Select destination bank</Text>
            </View>
            <Pressable onPress={close} style={styles.x}><Ionicons name="close" size={20} color={C.text} /></Pressable>
          </View>

          {showAll && (
            <View style={styles.searchWrap}>
              <Ionicons name="search" size={16} color={C.muted} />
              <TextInput style={styles.search} value={search} onChangeText={setSearch} placeholder="Search bank" placeholderTextColor={C.muted} autoFocus />
            </View>
          )}

          <FlatList
            data={showAll ? filtered : popular}
            keyExtractor={(item, i) => String(item.code || i)}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
            renderItem={Row}
            ListEmptyComponent={<Text style={styles.empty}>{banks.length ? "No banks found." : "Loading banks…"}</Text>}
            ListFooterComponent={!showAll && banks.length ? (
              <Pressable onPress={() => setShowAll(true)} style={styles.seeAll}>
                <Text style={styles.seeAllT}>Not any of these banks? <Text style={{ color: C.e1, fontWeight: "700" }}>See All Banks</Text></Text>
              </Pressable>
            ) : null}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" },
  card: { backgroundColor: C.ink2, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 8, maxHeight: "85%" },
  head: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 },
  title: { color: C.text, fontSize: 18, fontWeight: "800" },
  sub: { color: C.muted, fontSize: 12.5, marginTop: 2 },
  x: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" },
  searchWrap: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, marginBottom: 8 },
  search: { flex: 1, color: C.text, fontSize: 14, padding: 0 },
  bankRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  bankIcon: { width: 38, height: 38, borderRadius: 11, backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  bankName: { color: C.text, fontSize: 14.5, flex: 1 },
  statusChip: { flexDirection: "row", alignItems: "center", gap: 5 },
  statusDot: { width: 7, height: 7, borderRadius: 3.5 },
  statusT: { fontSize: 11, fontWeight: "700" },
  seeAll: { paddingVertical: 16, alignItems: "center" },
  seeAllT: { color: C.muted, fontSize: 13 },
  empty: { color: C.muted, textAlign: "center", paddingVertical: 30 },
});

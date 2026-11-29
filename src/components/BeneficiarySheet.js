import React from "react";
import { View, Text, Pressable, StyleSheet, Modal, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";

export function initials(name) {
  const p = String(name || "?").trim().split(/\s+/);
  return ((p[0]?.[0] || "") + (p[1]?.[0] || "")).toUpperCase() || "?";
}

// Bottom sheet listing saved beneficiaries. onSelect(beneficiary).
export default function BeneficiarySheet({ visible, beneficiaries, onSelect, onClose, title = "Saved Beneficiaries" }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.wrap}>
        <View style={styles.card}>
          <View style={styles.head}>
            <Text style={styles.title}>{title}</Text>
            <Pressable onPress={onClose} style={styles.x}><Ionicons name="close" size={20} color={C.text} /></Pressable>
          </View>
          <FlatList
            data={beneficiaries}
            keyExtractor={(item, i) => String(item.id || i)}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const name = item.name || item.beneficiary_name || "Beneficiary";
              const target = item.account_number_or_phone || item.account_number || item.phone || "";
              const sub = item.bank_name ? `${target} • ${item.bank_name}` : target;
              return (
                <Pressable style={styles.row} onPress={() => onSelect(item)}>
                  <View style={styles.avatar}><Text style={styles.avatarT}>{initials(name)}</Text></View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.name} numberOfLines={1}>{name}</Text>
                    <Text style={styles.sub} numberOfLines={1}>{sub}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={C.muted} />
                </Pressable>
              );
            }}
            ListEmptyComponent={<Text style={styles.empty}>No saved beneficiaries yet. They're added automatically after your first transfer.</Text>}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" },
  card: { backgroundColor: C.ink2, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 8, maxHeight: "80%" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  title: { color: C.text, fontSize: 18, fontWeight: "800" },
  x: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.line },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.e2, alignItems: "center", justifyContent: "center" },
  avatarT: { color: "#fff", fontWeight: "800", fontSize: 14 },
  name: { color: C.text, fontSize: 14.5, fontWeight: "700", textTransform: "capitalize" },
  sub: { color: C.muted, fontSize: 12, marginTop: 2 },
  empty: { color: C.muted, textAlign: "center", paddingVertical: 34, lineHeight: 20, paddingHorizontal: 10 },
});

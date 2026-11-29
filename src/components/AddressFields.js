import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Modal, FlatList, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { api } from "../api/client";

// Nigerian states and suggested cities, loaded once from the server.
let placesCache = null;
export async function loadPlaces() {
  if (placesCache) return placesCache;
  try {
    const r = await api.places();
    placesCache = r.states || {};
  } catch (e) {
    placesCache = {};
  }
  return placesCache;
}

/**
 * Address form: House No, Street, State (picker), City / Area (suggestions), Country (Nigeria).
 * value = { house_no, street, state, city }, onChange(next)
 */
export default function AddressFields({ value, onChange, inputStyle, labelStyle }) {
  const [places, setPlaces] = useState(placesCache || {});
  const [pickState, setPickState] = useState(false);
  const v = value || {};
  const set = (k, x) => onChange({ ...v, [k]: x });

  useEffect(() => { loadPlaces().then(setPlaces); }, []);

  const states = Object.keys(places);
  const q = String(v.city || "").toLowerCase();
  const suggestions = (places[v.state] || []).filter((c) => !q || c.toLowerCase().includes(q)).slice(0, 12);

  return (
    <View>
      <View style={st.row}>
        <View style={{ width: "32%" }}>
          <Text style={[st.label, labelStyle]}>House No *</Text>
          <TextInput style={[st.input, inputStyle]} value={v.house_no || ""} onChangeText={(x) => set("house_no", x)} placeholder="8B" placeholderTextColor={C.muted} maxLength={20} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[st.label, labelStyle]}>Street *</Text>
          <TextInput style={[st.input, inputStyle]} value={v.street || ""} onChangeText={(x) => set("street", x)} placeholder="Street name" placeholderTextColor={C.muted} maxLength={120} />
        </View>
      </View>

      <Text style={[st.label, labelStyle]}>State *</Text>
      <Pressable style={[st.input, inputStyle, st.select]} onPress={() => setPickState(true)}>
        <Text style={{ color: v.state ? C.text : C.muted, fontSize: 16 }}>{v.state || "Select state"}</Text>
        <Ionicons name="chevron-down" size={18} color={C.muted} />
      </Pressable>

      <Text style={[st.label, labelStyle]}>City / Area *</Text>
      <TextInput style={[st.input, inputStyle]} value={v.city || ""} onChangeText={(x) => set("city", x)}
        placeholder={v.state ? "Choose below or type" : "Select a state first"} placeholderTextColor={C.muted} maxLength={60} editable={!!v.state} />
      {!!v.state && suggestions.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }} keyboardShouldPersistTaps="handled">
          {suggestions.map((c) => (
            <Pressable key={c} onPress={() => set("city", c)} style={[st.chip, v.city === c && st.chipOn]}>
              <Text style={[st.chipT, v.city === c && { color: "#fff" }]}>{c}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <Text style={[st.label, labelStyle]}>Country</Text>
      <View style={[st.input, inputStyle, { opacity: 0.7 }]}><Text style={{ color: C.text, fontSize: 16 }}>Nigeria</Text></View>

      <Modal visible={pickState} transparent animationType="slide" onRequestClose={() => setPickState(false)}>
        <View style={st.mWrap}>
          <View style={st.mCard}>
            <Text style={st.mTitle}>Select state</Text>
            <FlatList
              data={states}
              keyExtractor={(x) => x}
              style={{ maxHeight: 420 }}
              renderItem={({ item }) => (
                <Pressable style={st.opt} onPress={() => { onChange({ ...v, state: item, city: "" }); setPickState(false); }}>
                  <Text style={[st.optT, v.state === item && { color: C.e1, fontWeight: "700" }]}>{item}</Text>
                  {v.state === item && <Ionicons name="checkmark" size={18} color={C.e1} />}
                </Pressable>
              )}
            />
            <Pressable style={st.close} onPress={() => setPickState(false)}><Text style={{ color: C.text, fontWeight: "600" }}>Close</Text></Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export function addressComplete(v) {
  return !!(v && String(v.house_no || "").trim() && String(v.street || "").trim().length >= 3 && v.state && String(v.city || "").trim().length >= 2);
}

const st = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  label: { color: C.muted, fontSize: 12.5, marginTop: 14, marginBottom: 8 },
  input: { backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, color: C.text, fontSize: 16 },
  select: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.ink2, marginRight: 8 },
  chipOn: { backgroundColor: C.e1, borderColor: C.e1 },
  chipT: { color: C.text, fontSize: 13 },
  mWrap: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" },
  mCard: { backgroundColor: C.ink2, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 34 },
  mTitle: { color: C.text, fontSize: 18, fontWeight: "800", marginBottom: 10 },
  opt: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.line },
  optT: { color: C.text, fontSize: 15.5 },
  close: { marginTop: 14, paddingVertical: 13, borderRadius: 12, alignItems: "center", backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line },
});

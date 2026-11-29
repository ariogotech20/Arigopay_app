import React, { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C, SHADOW } from "../theme";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

// Only address-type fields are editable. Name, phone and email are locked
// (they're identity / KYC fields and change through support, not self-serve).
export default function EditProfileScreen({ navigation }) {
  const { user, refreshUser } = useAuth();
  const u = user || {};
  const [address, setAddress] = useState(u.address ? String(u.address) : "");
  const [city, setCity] = useState(u.city ? String(u.city) : "");
  const [state, setState] = useState(u.state ? String(u.state) : "");
  const [busy, setBusy] = useState(false);

  const locked = [
    { icon: "person-outline", label: "Full name", value: u.full_name || [u.first_name, u.last_name].filter(Boolean).join(" ") || "N/A" },
    { icon: "call-outline", label: "Phone number", value: u.phone || "N/A" },
    { icon: "mail-outline", label: "Email", value: u.email || "N/A" },
  ];

  const save = async () => {
    if (!address.trim()) return Alert.alert("Address needed", "Enter your residential address.");
    setBusy(true);
    try {
      await api.updateProfile({ address: address.trim(), city: city.trim(), state: state.trim() });
      await refreshUser();
      Alert.alert("Saved", "Your details have been updated.", [{ text: "OK", onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert("Couldn't save", e.message);
    } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 56, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          <Text style={styles.title}>Edit Profile</Text>
        </View>

        <Text style={styles.section}>Contact & address</Text>
        <Text style={styles.label}>Residential address</Text>
        <View style={styles.field}>
          <Ionicons name="location-outline" size={18} color={C.muted} />
          <TextInput style={styles.fInput} value={address} onChangeText={setAddress} placeholder="House no, street, area" placeholderTextColor={C.muted} />
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>City</Text>
            <View style={styles.field}><TextInput style={styles.fInput} value={city} onChangeText={setCity} placeholder="City" placeholderTextColor={C.muted} /></View>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>State</Text>
            <View style={styles.field}><TextInput style={styles.fInput} value={state} onChangeText={setState} placeholder="State" placeholderTextColor={C.muted} /></View>
          </View>
        </View>

        <Text style={styles.section}>Locked details</Text>
        <View style={styles.lockedCard}>
          {locked.map((l, i) => (
            <View key={l.label} style={[styles.lockedRow, i === locked.length - 1 && { borderBottomWidth: 0 }]}>
              <Ionicons name={l.icon} size={18} color={C.muted} />
              <View style={{ flex: 1 }}>
                <Text style={styles.lockedLabel}>{l.label}</Text>
                <Text style={styles.lockedValue} numberOfLines={1}>{l.value}</Text>
              </View>
              <Ionicons name="lock-closed" size={15} color={C.muted} />
            </View>
          ))}
        </View>
        <Text style={styles.note}>Name, phone and email can't be changed here. Contact support if they're wrong.</Text>

        <Pressable onPress={save} disabled={busy} style={{ marginTop: 22 }}>
          <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaT}>Save changes</Text>}
          </LinearGradient>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "800" },
  section: { color: C.text, fontSize: 15, fontWeight: "800", marginTop: 18, marginBottom: 10 },
  label: { color: C.text, fontSize: 12.5, marginTop: 10, marginBottom: 8, fontWeight: "600" },
  field: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 15, ...SHADOW },
  fInput: { flex: 1, paddingVertical: 14, color: C.text, fontSize: 15 },
  row: { flexDirection: "row", gap: 12 },
  lockedCard: { backgroundColor: C.ink3, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 15 },
  lockedRow: { flexDirection: "row", alignItems: "center", gap: 13, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  lockedLabel: { color: C.muted, fontSize: 11.5 },
  lockedValue: { color: C.text, fontSize: 14, fontWeight: "600", marginTop: 2 },
  note: { color: C.muted, fontSize: 12, lineHeight: 17, marginTop: 10 },
  cta: { borderRadius: 15, paddingVertical: 16, alignItems: "center" },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
});

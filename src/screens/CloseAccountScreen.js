import React, { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

const REASONS = ["I no longer need it", "I have another account", "Fees or charges", "Problems with the service", "Privacy concerns", "Other"];

export default function CloseAccountScreen({ navigation }) {
  const { signOutLocal } = useAuth();
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = () => {
    if (!password) return Alert.alert("Password needed", "Enter your password to confirm.");
    Alert.alert("Close your account?", "This can't be undone. You will be signed out on every device.", [
      { text: "Keep my account", style: "cancel" },
      { text: "Close account", style: "destructive", onPress: doClose },
    ]);
  };
  const doClose = async () => {
    setBusy(true);
    try {
      const r = await api.closeAccount(password, reason);
      Alert.alert("Account closed", r.message || "Your account has been closed.");
      await signOutLocal();
    } catch (e) {
      Alert.alert("Couldn't close account", e.message);
    } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 56, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={{ marginBottom: 14 }}>
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </Pressable>
        <Text style={styles.h}>Close account</Text>
        <Text style={styles.sub}>We're sorry to see you go. Please read this first:</Text>

        <View style={styles.card}>
          {[
            ["wallet-outline", "Your wallet balance must be ₦0 and no transaction in progress."],
            ["log-out-outline", "You'll be signed out on every device and can't sign in again."],
            ["card-outline", "Your account number, cards and saved beneficiaries stop working."],
            ["shield-checkmark-outline", "We keep transaction records only for the period the law requires."],
          ].map(([icon, t]) => (
            <View key={t} style={styles.point}>
              <Ionicons name={icon} size={18} color={C.e1} />
              <Text style={styles.pointT}>{t}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.label}>Why are you leaving? (optional)</Text>
        <View style={styles.chips}>
          {REASONS.map((r) => (
            <Pressable key={r} onPress={() => setReason(reason === r ? "" : r)} style={[styles.chip, reason === r && styles.chipOn]}>
              <Text style={[styles.chipT, reason === r && { color: "#fff" }]}>{r}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Enter your password to confirm</Text>
        <View style={styles.field}>
          <Ionicons name="lock-closed-outline" size={17} color={C.muted} />
          <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry={!show}
            placeholder="Password" placeholderTextColor={C.muted} autoCapitalize="none" />
          <Pressable onPress={() => setShow(!show)} hitSlop={10}><Ionicons name={show ? "eye-off-outline" : "eye-outline"} size={19} color={C.muted} /></Pressable>
        </View>

        <Pressable onPress={submit} disabled={busy} style={[styles.danger, busy && { opacity: 0.6 }]}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.dangerT}>Close my account</Text>}
        </Pressable>
        <Pressable onPress={() => navigation.goBack()} style={styles.keep}><Text style={styles.keepT}>Keep my account</Text></Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  h: { color: C.text, fontSize: 25, fontWeight: "800" },
  sub: { color: C.muted, fontSize: 14, marginTop: 6, marginBottom: 16 },
  card: { backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 14, gap: 12, marginBottom: 20 },
  point: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  pointT: { flex: 1, color: C.text, fontSize: 13.5, lineHeight: 19 },
  label: { color: C.muted, fontSize: 12.5, fontWeight: "600", marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  chip: { borderWidth: 1, borderColor: C.line, backgroundColor: C.ink2, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 12 },
  chipOn: { backgroundColor: C.e1, borderColor: C.e1 },
  chipT: { color: C.text, fontSize: 12.5, fontWeight: "600" },
  field: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 15, marginBottom: 22 },
  input: { flex: 1, paddingVertical: 14, color: C.text, fontSize: 15 },
  danger: { backgroundColor: "#DC2626", borderRadius: 15, paddingVertical: 16, alignItems: "center", minHeight: 54, justifyContent: "center" },
  dangerT: { color: "#fff", fontSize: 15.5, fontWeight: "700" },
  keep: { alignItems: "center", paddingVertical: 16 },
  keepT: { color: C.e1, fontWeight: "700", fontSize: 14.5 },
});

import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { C, GRAD } from "../theme";
import { api } from "../api/client";

// Forgot PIN: email code + password, then a new PIN. Also unlocks a locked PIN.
export default function ForgotPinScreen({ navigation }) {
  const [sent, setSent] = useState(false);
  const [note, setNote] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const sendCode = async () => {
    setBusy(true);
    try {
      const r = await api.forgotPinSend();
      setSent(true); setNote(r.message || "We sent a code to your email."); setResendIn(60);
    } catch (e) {
      Alert.alert("Couldn't send code", e.message);
    } finally { setBusy(false); }
  };

  const reset = async () => {
    const c = code.replace(/\D/g, "");
    if (c.length !== 6) return Alert.alert("Enter the code", "Enter the 6 digit code from your email.");
    if (!password) return Alert.alert("Password needed", "Enter your account password.");
    if (!/^\d{4}$/.test(pin)) return Alert.alert("Check your PIN", "Your new PIN must be 4 digits.");
    if (pin !== pin2) return Alert.alert("PINs don't match", "Enter the same 4 digits in both boxes.");
    setBusy(true);
    try {
      const r = await api.forgotPinReset(password, c, pin, pin2);
      Alert.alert("PIN reset", r.message || "Your new PIN is set.", [{ text: "Done", onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert("Couldn't reset PIN", e.message);
    } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          <Text style={styles.title}>Forgot PIN</Text>
        </View>

        <View style={styles.iconWrap}><Ionicons name="key-outline" size={26} color={C.e1} /></View>
        <Text style={styles.h}>Reset your transaction PIN</Text>
        <Text style={styles.sub}>For your safety we'll confirm it's you with a code sent to your email and your password. This also unlocks a locked PIN.</Text>

        {!sent ? (
          <Pressable onPress={sendCode} disabled={busy}>
            <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaT}>Send code to my email</Text>}
            </LinearGradient>
          </Pressable>
        ) : (<>
          {!!note && <Text style={styles.note}>{note}</Text>}
          <Text style={styles.label}>6 digit code</Text>
          <View style={styles.field}>
            <Ionicons name="mail-unread-outline" size={17} color={C.muted} />
            <TextInput style={[styles.input, { letterSpacing: 6, fontWeight: "700" }]} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad" maxLength={6} placeholder="Code from email" placeholderTextColor={C.muted} autoComplete="one-time-code" textContentType="oneTimeCode" />
          </View>

          <Text style={styles.label}>Your password</Text>
          <View style={styles.field}>
            <Ionicons name="lock-closed-outline" size={17} color={C.muted} />
            <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry={!show} placeholder="Account password" placeholderTextColor={C.muted} autoCapitalize="none" />
            <Pressable onPress={() => setShow(!show)} hitSlop={10}><Ionicons name={show ? "eye-off-outline" : "eye-outline"} size={19} color={C.muted} /></Pressable>
          </View>

          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>New PIN</Text>
              <View style={styles.field}>
                <TextInput style={styles.input} value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, "").slice(0, 4))} keyboardType="number-pad" maxLength={4} secureTextEntry placeholder="4 digits" placeholderTextColor={C.muted} />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Confirm PIN</Text>
              <View style={styles.field}>
                <TextInput style={styles.input} value={pin2} onChangeText={(v) => setPin2(v.replace(/\D/g, "").slice(0, 4))} keyboardType="number-pad" maxLength={4} secureTextEntry placeholder="4 digits" placeholderTextColor={C.muted} />
              </View>
            </View>
          </View>

          <Pressable onPress={reset} disabled={busy} style={{ marginTop: 10 }}>
            <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaT}>Set new PIN</Text>}
            </LinearGradient>
          </Pressable>
          <Pressable onPress={sendCode} disabled={busy || resendIn > 0} style={{ alignItems: "center", marginTop: 16 }} hitSlop={8}>
            <Text style={{ color: resendIn > 0 ? C.muted : C.e1, fontWeight: "600" }}>{resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}</Text>
          </Pressable>
        </>)}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 56, paddingBottom: 80 },
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "700" },
  iconWrap: { width: 60, height: 60, borderRadius: 20, backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  h: { color: C.text, fontSize: 20, fontWeight: "800" },
  sub: { color: C.muted, fontSize: 13.5, marginTop: 6, marginBottom: 20, lineHeight: 19 },
  note: { color: C.mint, fontSize: 13, marginBottom: 12 },
  label: { color: C.muted, fontSize: 12.5, fontWeight: "600", marginBottom: 7, marginTop: 4 },
  field: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 15, marginBottom: 12 },
  input: { flex: 1, paddingVertical: 14, color: C.text, fontSize: 15 },
  cta: { borderRadius: 15, paddingVertical: 16, alignItems: "center", justifyContent: "center", minHeight: 54 },
  ctaT: { color: "#fff", fontSize: 15.5, fontWeight: "700" },
});

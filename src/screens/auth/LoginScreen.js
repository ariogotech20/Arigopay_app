import React, { useState, useEffect } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Alert, Linking } from "react-native";
import config from "../../../config";
import * as SecureStore from "expo-secure-store";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C, SHADOW } from "../../theme";
import { useAuth } from "../../context/AuthContext";
import CrystalLogo from "../../components/CrystalLogo";
import AuthWaves from "../../components/AuthWaves";
import { askLocationOnce } from "../../utils/location";

export default function LoginScreen({ navigation }) {
  const { login, enterApp, biometricUnlock } = useAuth();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [deviceStep, setDeviceStep] = useState(false);   // new phone: email code needed
  const [deviceCode, setDeviceCode] = useState("");

  useEffect(() => {
    (async () => {
      try { const saved = await SecureStore.getItemAsync("arigo_remember_phone"); if (saved) setPhone(saved); } catch (_) {}
      setTimeout(() => { askLocationOnce(); }, 600);
    })();
  }, []);

  const submit = async () => {
    if (!phone || !password) return Alert.alert("Missing details", "Enter your email, phone number or username, and your password.");
    if (deviceStep && deviceCode.replace(/\D/g, "").length !== 6) return Alert.alert("Enter the code", "Enter the 6 digit code we sent to your email.");
    setBusy(true);
    try {
      await login(phone, password, deviceStep ? deviceCode.replace(/\D/g, "") : undefined);
      try {
        if (remember) await SecureStore.setItemAsync("arigo_remember_phone", phone.trim());
        else await SecureStore.deleteItemAsync("arigo_remember_phone");
      } catch (_) {}
      setDeviceStep(false); setDeviceCode("");
      enterApp();
    } catch (e) {
      if (e.data && e.data.device_verification_required) {
        if (!deviceStep) { setDeviceStep(true); Alert.alert("Confirm this phone", e.message); }
        else { setDeviceCode(""); Alert.alert("Code not accepted", e.message); }
      } else {
        Alert.alert("Couldn't sign in", e.message);
      }
    }
    finally { setBusy(false); }
  };

  // Biometrics only works once there's a saved session on the device.
  const useBiometrics = async () => {
    let token = null;
    try { token = await SecureStore.getItemAsync("arigo_token"); } catch (_) {}
    if (!token) return Alert.alert("Biometrics", "Log in once with your password to enable biometric login.");
    const r = await biometricUnlock();
    if (!r.ok && r.reason === "unavailable") Alert.alert("Biometrics unavailable", "Set up fingerprint or Face ID on your device first.");
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.ink }}>
      <AuthWaves />
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        <View style={styles.topRow}>
          <View style={styles.brand}>
            <CrystalLogo size={40} logoScale={0.62} />
            <Text style={styles.wordmark}>ArigoPay</Text>
          </View>
          <Pressable onPress={() => navigation.navigate("Register")} hitSlop={6} style={{ alignItems: "flex-end" }}>
            <Text style={styles.topMuted}>New here?</Text>
            <Text style={styles.topLink}>Create an account →</Text>
          </Pressable>
        </View>

        <Text style={styles.h}>Welcome back</Text>
        <Text style={styles.sub}>Your money. <Text style={{ color: C.e1, fontWeight: "800" }}>Simplified.</Text></Text>

        <Text style={styles.label}>Email, phone number or username</Text>
        <View style={styles.field}>
          <Ionicons name="person-outline" size={18} color={C.muted} />
          <TextInput style={styles.fInput} value={phone} onChangeText={(v) => { setPhone(v); setDeviceStep(false); }} keyboardType="email-address" placeholder="you@email.com, 080... or @username" placeholderTextColor={C.muted} autoCapitalize="none" autoCorrect={false} />
        </View>

        <Text style={styles.label}>Password</Text>
        <View style={styles.field}>
          <Ionicons name="lock-closed-outline" size={18} color={C.muted} />
          <TextInput style={styles.fInput} value={password} onChangeText={setPassword} secureTextEntry={!show} placeholder="Your password" placeholderTextColor={C.muted} />
          <Pressable onPress={() => setShow(!show)} hitSlop={10}><Ionicons name={show ? "eye-off-outline" : "eye-outline"} size={19} color={C.muted} /></Pressable>
        </View>

        {deviceStep && (<>
          <Text style={styles.label}>Code sent to your email</Text>
          <View style={styles.field}>
            <Ionicons name="mail-unread-outline" size={18} color={C.muted} />
            <TextInput style={[styles.fInput, { letterSpacing: 6, fontWeight: "700" }]} value={deviceCode} onChangeText={(v) => setDeviceCode(v.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad" maxLength={6} placeholder="6 digit code" placeholderTextColor={C.muted} autoComplete="one-time-code" textContentType="oneTimeCode" />
          </View>
          <Text style={styles.deviceNote}>This phone is new to your account. The code confirms it's really you.</Text>
        </>)}

        <View style={styles.rowBetween}>
          <Pressable style={styles.remember} onPress={() => setRemember(!remember)} hitSlop={6}>
            <View style={[styles.check, remember && styles.checkOn]}>{remember && <Ionicons name="checkmark" size={13} color="#fff" />}</View>
            <Text style={styles.rememberT}>Remember me</Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(`${config.WEB_URL}/forgot-password`).catch(() => navigation.navigate("Support"))} hitSlop={6}>
            <Text style={styles.forgot}>Forgot password?</Text>
          </Pressable>
        </View>

        <Pressable onPress={submit} disabled={busy} style={{ marginTop: 20 }}>
          <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
            {busy ? <ActivityIndicator color="#fff" /> : (<><Text style={styles.ctaT}>{deviceStep ? "Confirm and log in" : "Log in"}</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></>)}
          </LinearGradient>
        </Pressable>

        <View style={styles.orRow}><View style={styles.hr} /><Text style={styles.orT}>or</Text><View style={styles.hr} /></View>

        <Pressable style={styles.bio} onPress={useBiometrics}>
          <Ionicons name="finger-print" size={20} color={C.e1} />
          <Text style={styles.bioT}>Use biometrics</Text>
        </Pressable>

        <View style={styles.trust}>
          <View style={styles.trustIcon}><Ionicons name="shield-checkmark" size={16} color="#fff" /></View>
          <Text style={styles.trustT}>Your money is protected with bank grade security.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 26, paddingTop: 64, paddingBottom: 150 },
  topRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 26 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  wordmark: { color: C.text, fontSize: 21, fontWeight: "800", letterSpacing: -0.3 },
  topMuted: { color: C.muted, fontSize: 12 },
  topLink: { color: C.e1, fontSize: 13, fontWeight: "700", marginTop: 2 },
  h: { color: C.text, fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  sub: { color: C.muted, marginTop: 6, marginBottom: 26, fontSize: 15.5 },
  label: { color: C.text, fontSize: 12.5, marginBottom: 8, marginTop: 6, fontWeight: "600" },
  field: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 15, ...SHADOW },
  fInput: { flex: 1, paddingVertical: 15, color: C.text, fontSize: 15 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14 },
  remember: { flexDirection: "row", alignItems: "center", gap: 8 },
  check: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: C.e1, borderColor: C.e1 },
  rememberT: { color: C.text, fontSize: 13, fontWeight: "500" },
  forgot: { color: C.e1, fontSize: 13, fontWeight: "600" },
  deviceNote: { color: C.muted, fontSize: 12, marginTop: 8, lineHeight: 17 },
  cta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 15, paddingVertical: 17 },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
  orRow: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 16 },
  hr: { flex: 1, height: 1, backgroundColor: C.line },
  orT: { color: C.muted, fontSize: 13 },
  bio: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line, borderRadius: 15, paddingVertical: 15 },
  bioT: { color: C.e1, fontSize: 15, fontWeight: "700" },
  trust: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.ink3, borderRadius: 14, padding: 14, marginTop: 22 },
  trustIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: C.e1, alignItems: "center", justifyContent: "center" },
  trustT: { flex: 1, color: C.text, fontSize: 12.5, fontWeight: "600", lineHeight: 17 },
});

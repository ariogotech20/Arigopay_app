import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C, SHADOW } from "../../theme";
import { useAuth } from "../../context/AuthContext";
import CrystalLogo from "../../components/CrystalLogo";
import AuthWaves from "../../components/AuthWaves";

// Returning user (token on device). Matches prototype image 3. Biometrics is
// offered automatically on open; password re-auth is the fallback.
export default function UnlockScreen({ navigation }) {
  const { user, login, biometricUnlock, enterApp, logout, biometricEnabled } = useAuth();
  const [phone, setPhone] = useState(user?.phone ? String(user.phone) : "");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (biometricEnabled) biometricUnlock(); }, [biometricEnabled]);

  const submit = async () => {
    if (!phone || !password) return Alert.alert("Missing details", "Enter your phone number and password.");
    setBusy(true);
    try { await login(phone, password); enterApp(); }
    catch (e) { Alert.alert("Couldn't sign in", e.message); }
    finally { setBusy(false); }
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
          <View style={styles.badge}>
            <View style={styles.badgeShield}><Ionicons name="shield-checkmark" size={16} color="#fff" /></View>
            <Text style={styles.badgeT}>Safe • Fast • Reliable</Text>
          </View>
        </View>

        <Text style={styles.h}>Welcome back</Text>
        <Text style={styles.sub}>Your money. <Text style={{ color: C.e1, fontWeight: "800" }}>Simplified.</Text></Text>
        <Text style={styles.sub2}>Log in to your account and stay in control.</Text>

        <Text style={styles.label}>Phone number</Text>
        <View style={styles.field}>
          <Ionicons name="call-outline" size={18} color={C.muted} />
          <TextInput style={styles.fInput} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="080..." placeholderTextColor={C.muted} autoCapitalize="none" />
        </View>

        <Text style={styles.label}>Password</Text>
        <View style={styles.field}>
          <Ionicons name="lock-closed-outline" size={18} color={C.muted} />
          <TextInput style={styles.fInput} value={password} onChangeText={setPassword} secureTextEntry={!show} placeholder="At least 6 characters" placeholderTextColor={C.muted} />
          <Pressable onPress={() => setShow(!show)} hitSlop={10}><Ionicons name={show ? "eye-off-outline" : "eye-outline"} size={19} color={C.muted} /></Pressable>
        </View>

        <View style={styles.rowBetween}>
          <Pressable style={styles.remember} onPress={() => setRemember(!remember)} hitSlop={6}>
            <View style={[styles.check, remember && styles.checkOn]}>{remember && <Ionicons name="checkmark" size={13} color="#fff" />}</View>
            <Text style={styles.rememberT}>Remember me</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate("Support")} hitSlop={6}>
            <Text style={styles.forgot}>Forgot password?</Text>
          </Pressable>
        </View>

        <Pressable onPress={submit} disabled={busy} style={{ marginTop: 20 }}>
          <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
            {busy ? <ActivityIndicator color="#fff" /> : (<><Text style={styles.ctaT}>Log in</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></>)}
          </LinearGradient>
        </Pressable>

        <Pressable style={styles.linkWrap} onPress={logout}>
          <Text style={styles.link}>New here? <Text style={{ color: C.e1, fontWeight: "700" }}>Create an account</Text></Text>
        </Pressable>

        <View style={styles.trust}>
          <View style={styles.trustIcon}><Ionicons name="lock-closed" size={15} color="#fff" /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.trustT}>Your money is protected with bank grade security.</Text>
            <Text style={styles.trustS}>Advanced encryption. Always.</Text>
          </View>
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
  badge: { alignItems: "center", gap: 5 },
  badgeShield: { width: 34, height: 34, borderRadius: 12, backgroundColor: C.e1, alignItems: "center", justifyContent: "center", ...SHADOW },
  badgeT: { color: C.e1, fontSize: 10, fontWeight: "700" },
  h: { color: C.text, fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  sub: { color: C.muted, marginTop: 6, fontSize: 15.5 },
  sub2: { color: C.muted, marginTop: 8, marginBottom: 24, fontSize: 13.5, lineHeight: 19 },
  label: { color: C.text, fontSize: 12.5, marginBottom: 8, marginTop: 6, fontWeight: "600" },
  field: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 15, ...SHADOW },
  fInput: { flex: 1, paddingVertical: 15, color: C.text, fontSize: 15 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14 },
  remember: { flexDirection: "row", alignItems: "center", gap: 8 },
  check: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: C.e1, borderColor: C.e1 },
  rememberT: { color: C.text, fontSize: 13, fontWeight: "500" },
  forgot: { color: C.e1, fontSize: 13, fontWeight: "600" },
  cta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 15, paddingVertical: 17 },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
  linkWrap: { marginTop: 18, alignItems: "center" },
  link: { color: C.muted, fontSize: 14 },
  trust: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.ink3, borderRadius: 14, padding: 14, marginTop: 24 },
  trustIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: C.e1, alignItems: "center", justifyContent: "center" },
  trustT: { color: C.text, fontSize: 12.5, fontWeight: "600", lineHeight: 17 },
  trustS: { color: C.muted, fontSize: 11.5, marginTop: 1 },
});

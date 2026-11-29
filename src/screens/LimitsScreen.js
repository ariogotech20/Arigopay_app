import React, { useCallback, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ActivityIndicator, ScrollView } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { C, GRAD } from "../theme";
import { api } from "../api/client";

const ngn = (n) => "₦" + Number(n || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 });

// Daily transfer limit: lower instantly, raise with an email code.
export default function LimitsScreen({ navigation }) {
  const [s, setS] = useState(null);
  const [limit, setLimit] = useState("");
  const [pin, setPin] = useState("");
  const [code, setCode] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { const r = await api.limits(); setS(r); setLimit(String(Math.round(r.daily_limit))); } catch (e) {}
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const save = async () => {
    const v = Number(String(limit).replace(/[^0-9]/g, ""));
    if (!v || v < 1000) return Alert.alert("Limit", "Enter at least ₦1,000.");
    if (!/^\d{4}$/.test(pin)) return Alert.alert("PIN", "Enter your 4 digit transaction PIN.");
    if (needCode && !/^\d{6}$/.test(code)) return Alert.alert("Code", "Enter the 6 digit code from your email.");
    setBusy(true);
    try {
      const r = await api.setLimit(v, pin, needCode ? code : undefined);
      if (r.needs_code) { setNeedCode(true); Alert.alert("Check your email", r.message); }
      else { Alert.alert("Saved", r.message); setNeedCode(false); setCode(""); setPin(""); load(); }
    } catch (e) { Alert.alert("Couldn't save", e.message); }
    finally { setBusy(false); }
  };

  return (
    <View style={st.wrap}>
      <View style={st.head}>
        <Pressable onPress={() => navigation.goBack()} style={st.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
        <Text style={st.title}>Daily transfer limit</Text>
      </View>
      {!s ? <ActivityIndicator color={C.e1} style={{ marginTop: 40 }} /> : (
        <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
          <View style={st.card}>
            <Row k="Your limit" v={ngn(s.daily_limit)} />
            <Row k="Sent today" v={ngn(s.spent_today)} />
            <Row k="Left today" v={ngn(s.remaining)} strong />
          </View>
          <Text style={st.label}>New daily limit (up to {ngn(s.max_limit)})</Text>
          <TextInput style={st.input} value={limit} onChangeText={(x) => { setLimit(x.replace(/[^0-9]/g, "")); setNeedCode(false); }} keyboardType="number-pad" />
          {!s.is_tier2 && <Text style={st.hint}>Complete Tier 2 verification for a higher limit.</Text>}
          <Text style={st.label}>Transaction PIN</Text>
          <TextInput style={st.input} value={pin} onChangeText={(x) => setPin(x.replace(/\D/g, "").slice(0, 4))} keyboardType="number-pad" secureTextEntry maxLength={4} />
          {needCode && (<>
            <Text style={st.label}>6 digit code from your email</Text>
            <TextInput style={st.input} value={code} onChangeText={(x) => setCode(x.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" maxLength={6} />
          </>)}
          <Pressable onPress={save} disabled={busy} style={{ marginTop: 22 }}>
            <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={st.cta}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={st.ctaT}>{needCode ? "Confirm new limit" : "Save limit"}</Text>}
            </LinearGradient>
          </Pressable>
          <Text style={st.note}>Lowering your limit works straight away. Raising it needs a code we send to your email. The limit covers Arigo Pay and bank transfers together.</Text>
        </ScrollView>
      )}
    </View>
  );
}

function Row({ k, v, strong }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8 }}>
      <Text style={{ color: C.muted }}>{k}</Text>
      <Text style={{ color: strong ? C.e1 : C.text, fontWeight: strong ? "800" : "700" }}>{v}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.ink },
  head: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 56, paddingHorizontal: 20 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.line },
  title: { color: C.text, fontSize: 20, fontWeight: "800" },
  card: { backgroundColor: C.ink2, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line },
  label: { color: C.muted, fontSize: 12.5, marginTop: 16, marginBottom: 8 },
  input: { backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, color: C.text, fontSize: 16 },
  hint: { color: C.muted, fontSize: 12, marginTop: 6 },
  cta: { borderRadius: 15, paddingVertical: 16, alignItems: "center", minHeight: 54, justifyContent: "center" },
  ctaT: { color: "#fff", fontWeight: "800", fontSize: 16 },
  note: { color: C.muted, fontSize: 12, marginTop: 16, lineHeight: 18 },
});

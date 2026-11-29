import React, { useState, useEffect } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C } from "../../theme";
import { api } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import BeneficiarySheet from "../../components/BeneficiarySheet";
import NetworkHealth from "../../components/NetworkHealth";

const NETWORKS = [
  { code: "mtn", name: "MTN", color: "#FFCC00" },
  { code: "airtel", name: "Airtel", color: "#E4002B" },
  { code: "glo", name: "Glo", color: "#00A651" },
  { code: "9mobile", name: "9mobile", color: "#006E51" },
];
const QUICK = [100, 200, 500, 1000, 2000, 5000];

export default function AirtimeScreen({ navigation, route }) {
  const { user } = useAuth();
  const rpt = route?.params?.repeat;
  const [network, setNetwork] = useState(rpt?.network && NETWORKS.some((n) => n.code === rpt.network) ? rpt.network : "mtn");
  const [phone, setPhone] = useState(rpt?.phone ? String(rpt.phone) : "");
  const [amount, setAmount] = useState(rpt?.amount ? String(rpt.amount) : "");
  const [benOpen, setBenOpen] = useState(false);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [netStat, setNetStat] = useState({});

  useEffect(() => {
    api.beneficiaries("airtime").then((r) => setBeneficiaries(r.beneficiaries || [])).catch(() => {});
    api.networkStatus().then((r) => setNetStat(r.networks || {})).catch(() => {});
  }, []);

  const pickBeneficiary = (b) => {
    setBenOpen(false);
    setPhone(String(b.account_number_or_phone || b.phone || ""));
    const net = String(b.network || b.bank_name || "").toLowerCase();
    if (NETWORKS.some((n) => n.code === net)) setNetwork(net);
  };

  const start = () => {
    if (!phone || phone.length < 11) return Alert.alert("Check the number", "Enter a valid 11 digit phone number.");
    if (!amount || Number(amount) < 50) return Alert.alert("Check the amount", "Minimum airtime is ₦50.");
    navigation.navigate("ConfirmTransfer", { tx: {
      kind: "airtime", amount: Number(amount), network, phone: phone.trim(),
      sourceName: user?.full_name || "Your wallet", charge: 0,
    } });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 300 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={styles.head}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          <View><Text style={styles.title}>Buy Airtime</Text><Text style={styles.subtitle}>Top up any number, all networks</Text></View>
        </View>

        <Text style={styles.label}>Network</Text>
        <View style={styles.netRow}>
          {NETWORKS.map((n) => (
            <Pressable key={n.code} onPress={() => setNetwork(n.code)} style={[styles.net, network === n.code && styles.netActive]}>
              <View style={[styles.netDot, { backgroundColor: n.color }]} />
              <Text style={[styles.netName, network === n.code && { color: C.text }]}>{n.name}</Text>
            </Pressable>
          ))}
        </View>
        <NetworkHealth name={NETWORKS.find((n) => n.code === network)?.name || network} info={netStat[network]} />

        <View style={styles.rowLabel}>
          <Text style={styles.label}>Phone number</Text>
          <Pressable onPress={() => setBenOpen(true)}><Text style={styles.savedLink}>Saved Beneficiaries</Text></Pressable>
        </View>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad"
          placeholder="080..." placeholderTextColor={C.muted} maxLength={11} />

        <Text style={styles.label}>Amount</Text>
        <TextInput style={styles.input} value={amount} onChangeText={setAmount} keyboardType="number-pad"
          placeholder="₦ amount" placeholderTextColor={C.muted} />
        <View style={styles.quickRow}>
          {QUICK.map((q) => (
            <Pressable key={q} onPress={() => setAmount(String(q))} style={[styles.quick, Number(amount) === q && styles.quickActive]}>
              <Text style={[styles.quickT, Number(amount) === q && { color: "#fff" }]}>₦{q}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable onPress={start} style={{ marginTop: 26 }}>
          <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
            <Text style={styles.ctaT}>Buy {amount ? "₦" + amount : "Airtime"}</Text>
          </LinearGradient>
        </Pressable>
      </ScrollView>

      <BeneficiarySheet visible={benOpen} beneficiaries={beneficiaries} onClose={() => setBenOpen(false)} onSelect={pickBeneficiary} title="Saved numbers" />
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 18, fontWeight: "800" },
  subtitle: { color: C.muted, fontSize: 12, marginTop: 2 },
  label: { color: C.muted, fontSize: 12.5, marginTop: 16, marginBottom: 8 },
  rowLabel: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  savedLink: { color: C.e1, fontSize: 12.5, fontWeight: "700", marginBottom: 8 },
  netRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  net: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line },
  netActive: { borderColor: C.e1, backgroundColor: "rgba(22,103,224,0.12)" },
  netDot: { width: 12, height: 12, borderRadius: 6 },
  netName: { color: C.muted, fontSize: 13, fontWeight: "600" },
  input: { backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, color: C.text, fontSize: 16 },
  quickRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  quick: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line },
  quickActive: { backgroundColor: C.e2, borderColor: C.e2 },
  quickT: { color: C.muted, fontSize: 13, fontWeight: "600" },
  cta: { borderRadius: 15, paddingVertical: 16, alignItems: "center" },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
});

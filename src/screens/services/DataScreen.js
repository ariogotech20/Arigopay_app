import React, { useState, useEffect } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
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
const money = (n) => "₦" + Number(n || 0).toLocaleString("en-NG");

export default function DataScreen({ navigation, route }) {
  const rpt = route?.params?.repeat;
  const [network, setNetwork] = useState(rpt?.network ? String(rpt.network).toLowerCase() : "mtn");
  const [phone, setPhone] = useState(rpt?.phone ? String(rpt.phone) : "");
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [selected, setSelected] = useState(null);
  const [benOpen, setBenOpen] = useState(false);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [netStat, setNetStat] = useState({});

  useEffect(() => {
    (async () => {
      try {
        const r = await api.dataPlans();
        const list = r.plans || [];
        setPlans(list);
        // Repeat: pre-select the same plan once plans are loaded.
        if (rpt?.planCode) {
          const match = list.find((p) => String(p.plan_code || p.id) === String(rpt.planCode));
          if (match) setSelected(match);
        }
      }
      catch (e) { Alert.alert("Couldn't load plans", e.message); }
      finally { setLoading(false); }
    })();
    api.beneficiaries("data").then((r) => setBeneficiaries(r.beneficiaries || [])).catch(() => {});
    api.networkStatus().then((r) => setNetStat(r.networks || {})).catch(() => {});
  }, []);

  const pickBeneficiary = (b) => {
    setBenOpen(false);
    setPhone(String(b.account_number_or_phone || b.phone || ""));
    const net = String(b.network || b.bank_name || "").toLowerCase();
    if (NETWORKS.some((n) => n.code === net)) { setNetwork(net); setSelected(null); }
  };

  const netPlans = plans.filter((p) => String(p.network || "").toLowerCase() === network);

  const start = () => {
    if (!phone || phone.length < 11) return Alert.alert("Check the number", "Enter a valid 11 digit phone number.");
    if (!selected) return Alert.alert("Pick a plan", "Select a data plan to continue.");
    navigation.navigate("ConfirmTransfer", { tx: {
      kind: "data", amount: Number(selected.selling_price ?? selected.price ?? 0),
      network, phone: phone.trim(), planCode: selected.plan_code || selected.id, planName: selected.name,
      sourceName: user?.full_name || "Your wallet", charge: 0,
    } });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 300 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={styles.head}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          <View><Text style={styles.title}>Buy Data</Text><Text style={styles.subtitle}>Data bundles for all networks</Text></View>
        </View>

        <Text style={styles.label}>Network</Text>
        <View style={styles.netRow}>
          {NETWORKS.map((n) => (
            <Pressable key={n.code} onPress={() => { setNetwork(n.code); setSelected(null); }}
              style={[styles.net, network === n.code && styles.netActive]}>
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

        <Text style={styles.label}>Choose a plan</Text>
        {loading ? <ActivityIndicator color={C.e1} style={{ marginTop: 16 }} />
          : netPlans.length === 0 ? <Text style={styles.none}>No plans available for this network right now.</Text>
          : netPlans.map((p) => {
              const on = selected && (selected.plan_code || selected.id) === (p.plan_code || p.id);
              return (
                <Pressable key={p.id || p.plan_code} onPress={() => setSelected(p)}
                  style={[styles.plan, on && styles.planOn]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planName}>{p.name}</Text>
                    {!!p.validity && <Text style={styles.planMeta}>{p.validity}</Text>}
                  </View>
                  <Text style={[styles.planPrice, on && { color: C.e1 }]}>{money(p.selling_price ?? p.price)}</Text>
                </Pressable>
              );
            })}

        <Pressable onPress={start} style={{ marginTop: 24 }}>
          <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
            <Text style={styles.ctaT}>{selected ? "Buy " + money(selected.selling_price ?? selected.price) : "Buy Data"}</Text>
          </LinearGradient>
        </Pressable>
      </ScrollView>

      <BeneficiarySheet visible={benOpen} beneficiaries={beneficiaries} onClose={() => setBenOpen(false)} onSelect={pickBeneficiary} title="Saved numbers" />
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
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
  none: { color: C.muted, fontSize: 13, marginTop: 12 },
  plan: { flexDirection: "row", alignItems: "center", padding: 15, borderRadius: 14, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, marginBottom: 10 },
  planOn: { borderColor: C.e1, backgroundColor: "rgba(22,103,224,0.10)" },
  planName: { color: C.text, fontSize: 14.5, fontWeight: "600" },
  planMeta: { color: C.muted, fontSize: 12, marginTop: 2 },
  planPrice: { color: C.text, fontSize: 15, fontWeight: "700" },
  cta: { borderRadius: 15, paddingVertical: 16, alignItems: "center" },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
});

import React, { useState, useEffect } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C } from "../../theme";
import { api } from "../../api/client";
import { money } from "../../utils/txn";
import { useAuth } from "../../context/AuthContext";
import BeneficiarySheet from "../../components/BeneficiarySheet";

export default function SendScreen({ navigation, route }) {
  const { user } = useAuth();
  const prefill = route.params?.prefill;
  const [wallet, setWallet] = useState({ balance: 0, wallet_number: "" });
  const [recipient, setRecipient] = useState(prefill?.recipient || "");
  const [resolved, setResolved] = useState(null); // { name, wallet_number }
  const [resolving, setResolving] = useState(false);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [benOpen, setBenOpen] = useState(false);
  const [beneficiaries, setBeneficiaries] = useState([]);

  useEffect(() => {
    api.balance().then((b) => setWallet({ balance: b.balance || 0, wallet_number: b.wallet_number || "" })).catch(() => {});
    api.beneficiaries("transfer").then((r) => setBeneficiaries(r.beneficiaries || [])).catch(() => {});
    if (prefill?.recipient) doResolve(prefill.recipient);
  }, []);

  const doResolve = async (value) => {
    const v = (value ?? recipient).trim().replace(/^@/, "");
    setResolved(null);
    if (v.length < 3) return;
    setResolving(true);
    try { const r = await api.resolveRecipient(v); setResolved({ name: r.name, wallet_number: r.wallet_number }); setRecipient(v); }
    catch (e) { setResolved(null); }
    finally { setResolving(false); }
  };

  const pickBeneficiary = (b) => {
    setBenOpen(false);
    const target = b.account_number_or_phone || b.account_number || b.phone || "";
    setRecipient(target); doResolve(target);
  };

  const valid = resolved && Number(amount) >= 50;
  const holder = user?.full_name || [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "Your wallet";

  const proceed = () => {
    if (!valid) return;
    navigation.navigate("ConfirmTransfer", { tx: {
      kind: "arigo", amount: Number(amount), narration: note.trim(),
      recipientName: resolved.name, recipientTarget: recipient,
      sourceName: holder, sourceAccount: user?.username ? "@" + user.username : "Arigo Pay wallet", charge: 0,
    } });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 320 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={styles.head}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          <View><Text style={styles.title}>Arigo Transfer</Text><Text style={styles.subtitle}>Send to another Arigo wallet</Text></View>
        </View>

        <Text style={styles.label}>Select Account</Text>
        <View style={styles.acctCard}>
          <View style={styles.acctIcon}><Ionicons name="wallet" size={18} color={C.e1} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.acctName} numberOfLines={1}>{holder}</Text>
            <Text style={styles.acctNo}>{user?.username ? "@" + user.username : "Arigo Pay wallet"}</Text>
          </View>
          <Text style={styles.acctBal}>{money(wallet.balance)}</Text>
        </View>

        <View style={styles.rowLabel}>
          <Text style={styles.label}>Recipient (phone number or username)</Text>
          <Pressable onPress={() => setBenOpen(true)}><Text style={styles.savedLink}>Saved Beneficiaries</Text></Pressable>
        </View>
        <TextInput style={styles.input} value={recipient} onChangeText={(t) => { setRecipient(t); setResolved(null); }}
          onBlur={() => doResolve()} autoCapitalize="none" placeholder="e.g. 08012345678 or @username" placeholderTextColor={C.muted} />

        {resolving && <View style={styles.resolveRow}><ActivityIndicator size="small" color={C.e1} /><Text style={styles.resolveT}>Finding account…</Text></View>}
        {resolved && !resolving && (
          <View style={styles.nameCard}>
            <View style={styles.avatar}><Text style={styles.avatarT}>{(resolved.name || "?").slice(0, 1).toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}><Text style={styles.nameT}>{resolved.name}</Text><Text style={styles.nameSub}>Arigo Pay account</Text></View>
            <Ionicons name="checkmark-circle" size={20} color={C.mint} />
          </View>
        )}

        <Text style={styles.label}>Amount</Text>
        <TextInput style={styles.input} value={amount} onChangeText={setAmount} keyboardType="number-pad"
          placeholder="Enter amount" placeholderTextColor={C.muted} />

        <Text style={styles.label}>Narration</Text>
        <TextInput style={styles.input} value={note} onChangeText={setNote} placeholder="Enter narration"
          placeholderTextColor={C.muted} maxLength={100} />

        <Pressable onPress={proceed} disabled={!valid} style={{ marginTop: 24, opacity: valid ? 1 : 0.5 }}>
          <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}><Text style={styles.ctaT}>Proceed</Text></LinearGradient>
        </Pressable>
      </ScrollView>

      <BeneficiarySheet visible={benOpen} beneficiaries={beneficiaries} onClose={() => setBenOpen(false)} onSelect={pickBeneficiary} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 18 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 18, fontWeight: "800" },
  subtitle: { color: C.muted, fontSize: 12, marginTop: 2 },
  label: { color: C.muted, fontSize: 12.5, marginTop: 16, marginBottom: 8 },
  rowLabel: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  savedLink: { color: C.e1, fontSize: 12.5, fontWeight: "700", marginBottom: 8 },
  input: { backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, color: C.text, fontSize: 16 },
  acctCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14 },
  acctIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" },
  acctName: { color: C.text, fontSize: 14, fontWeight: "700", textTransform: "capitalize" },
  acctNo: { color: C.muted, fontSize: 12, marginTop: 2 },
  acctBal: { color: C.text, fontSize: 14, fontWeight: "800" },
  resolveRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  resolveT: { color: C.muted, fontSize: 12.5 },
  nameCard: { flexDirection: "row", alignItems: "center", gap: 11, backgroundColor: "rgba(52,229,176,0.08)", borderWidth: 1, borderColor: "rgba(52,229,176,0.3)", borderRadius: 14, padding: 12, marginTop: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.e2, alignItems: "center", justifyContent: "center" },
  avatarT: { color: "#fff", fontWeight: "800", fontSize: 15 },
  nameT: { color: C.text, fontSize: 14.5, fontWeight: "700", textTransform: "capitalize" },
  nameSub: { color: C.muted, fontSize: 12, marginTop: 2 },
  cta: { borderRadius: 15, paddingVertical: 16, alignItems: "center" },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
});

import React, { useState, useEffect, useMemo } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C } from "../../theme";
import { api } from "../../api/client";
import { money } from "../../utils/txn";
import { useAuth } from "../../context/AuthContext";
import BankPickerSheet from "../../components/BankPickerSheet";
import BeneficiarySheet from "../../components/BeneficiarySheet";
import NetworkHealth from "../../components/NetworkHealth";

const FEE = 10;
const POPULAR = ["opay", "palmpay", "moniepoint", "kuda", "guaranty trust", "access bank", "first bank of nigeria", "united bank for africa", "zenith bank"];

// resolve with limited concurrency so we never burst the API/firewall
async function mapLimit(items, limit, fn) {
  const out = []; let idx = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }).map(async () => {
    while (idx < items.length) { const i = idx++; try { out[i] = await fn(items[i]); } catch (_) { out[i] = null; } }
  });
  await Promise.all(workers);
  return out;
}

export default function BankTransferScreen({ navigation, route }) {
  const { user } = useAuth();
  const prefill = route.params?.prefill;
  const [wallet, setWallet] = useState({ balance: 0, wallet_number: "" });
  const [banks, setBanks] = useState([]);
  const [account, setAccount] = useState(prefill?.account || "");
  const [bank, setBank] = useState(prefill?.bank || null);
  const [accountName, setAccountName] = useState(prefill?.name || "");
  const [suggesting, setSuggesting] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [resolvingOne, setResolvingOne] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [benOpen, setBenOpen] = useState(false);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [bankStat, setBankStat] = useState({ overall: null, banks: {} });

  useEffect(() => {
    api.balance().then((b) => setWallet({ balance: b.balance || 0, wallet_number: b.wallet_number || "" })).catch(() => {});
    api.banks().then((r) => { const d = r.data || r.banks || []; setBanks(Array.isArray(d) ? d : Object.values(d)); }).catch(() => setBanks([]));
    api.beneficiaries("bank").then((r) => setBeneficiaries(r.beneficiaries || [])).catch(() => {});
    api.bankStatus().then((r) => setBankStat({ overall: r.overall || null, banks: r.banks || {} })).catch(() => {});
  }, []);

  const popularBanks = useMemo(() => {
    const out = [];
    for (const key of POPULAR) {
      const hit = banks.find((b) => String(b.name || "").toLowerCase().includes(key));
      if (hit && !out.some((x) => x.code === hit.code)) out.push({ name: hit.name, code: hit.code });
    }
    return out;
  }, [banks]);

  // When 10 digits are entered, auto-suggest matching banks (throttled).
  useEffect(() => {
    setBank(null); setAccountName(""); setSuggestions([]);
    if (account.length !== 10 || popularBanks.length === 0) return;
    let cancelled = false;
    (async () => {
      setSuggesting(true);
      const res = await mapLimit(popularBanks, 3, (b) => api.resolveAccount(b.code, account).then((r) => ({ bank: b, name: r.account_name })));
      if (cancelled) return;
      const ok = res.filter((r) => r && r.name);
      setSuggestions(ok);
      setSuggesting(false);
    })();
    return () => { cancelled = true; };
  }, [account, popularBanks]);

  const pickSuggestion = (s) => { setBank(s.bank); setAccountName(s.name); };

  const pickFromAll = async (b) => {
    setPickerOpen(false);
    setBank({ name: b.name, code: b.code }); setAccountName(""); setResolvingOne(true);
    try { const r = await api.resolveAccount(b.code, account); setAccountName(r.account_name || ""); }
    catch (e) { setAccountName(""); Alert.alert("Couldn't verify", "That account number isn't valid for " + b.name + "."); }
    finally { setResolvingOne(false); }
  };

  const pickBeneficiary = (b) => {
    setBenOpen(false);
    setAccount(String(b.account_number_or_phone || b.account_number || ""));
    if (b.bank_code) { setBank({ name: b.bank_name || "Bank", code: b.bank_code }); }
  };

  const total = (Number(amount) || 0) + FEE;
  const valid = account.length === 10 && bank?.code && accountName && Number(amount) >= 100;

  const proceed = () => {
    if (!valid) return;
    navigation.navigate("ConfirmTransfer", { tx: {
      kind: "bank", amount: Number(amount), narration: note.trim(),
      recipientName: accountName, accountNumber: account, bankName: bank.name, bankCode: bank.code,
      sourceName: user?.full_name || "Your wallet", sourceAccount: user?.username ? "@" + user.username : "Arigo Pay wallet", charge: FEE,
    } });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 320 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={styles.head}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          <View><Text style={styles.title}>Other Bank Account</Text><Text style={styles.subtitle}>Send money to another bank account</Text></View>
        </View>

        <NetworkHealth name="Bank transfers" info={bankStat.overall} />

        <Text style={styles.label}>Select Account</Text>
        <View style={styles.acctCard}>
          <View style={styles.acctIcon}><Ionicons name="wallet" size={18} color={C.e1} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.acctName} numberOfLines={1}>{user?.full_name || "Your wallet"}</Text>
            <Text style={styles.acctNo}>{user?.username ? "@" + user.username : "Arigo Pay wallet"}</Text>
          </View>
          <Text style={styles.acctBal}>{money(wallet.balance)}</Text>
        </View>

        <View style={styles.rowLabel}>
          <Text style={styles.label}>Destination Account</Text>
          <Pressable onPress={() => setBenOpen(true)}><Text style={styles.savedLink}>Saved Beneficiaries</Text></Pressable>
        </View>
        <TextInput style={styles.input} value={account} onChangeText={(t) => setAccount(t.replace(/\D/g, ""))}
          keyboardType="number-pad" placeholder="Enter 10 digit account number" placeholderTextColor={C.muted} maxLength={10} />

        {/* auto-suggest once 10 digits are in */}
        {account.length === 10 && !bank && (
          <View style={{ marginTop: 14 }}>
            {suggesting ? (
              <View style={styles.resolveRow}><ActivityIndicator size="small" color={C.e1} /><Text style={styles.resolveT}>Finding the account…</Text></View>
            ) : suggestions.length > 0 ? (
              <>
                <Text style={styles.subhead}>Select the account</Text>
                {suggestions.map((s) => (
                  <Pressable key={s.bank.code} style={styles.sugg} onPress={() => pickSuggestion(s)}>
                    <View style={styles.suggIcon}><Ionicons name="business" size={17} color={C.e1} /></View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.suggName} numberOfLines={1}>{s.name}</Text>
                      <Text style={styles.suggBank} numberOfLines={1}>{s.bank.name}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={C.muted} />
                  </Pressable>
                ))}
              </>
            ) : (
              <Text style={styles.noMatch}>No match in common banks. Pick the bank below.</Text>
            )}
            <Pressable onPress={() => setPickerOpen(true)} style={styles.seeAll} disabled={!banks.length}>
              <Text style={styles.seeAllT}>Not any of these banks? <Text style={{ color: C.e1, fontWeight: "700" }}>See All Banks</Text></Text>
            </Pressable>
          </View>
        )}

        {/* confirmed recipient */}
        {bank && (
          <View style={styles.nameCard}>
            {resolvingOne ? <ActivityIndicator size="small" color={C.mint} />
              : <Ionicons name={accountName ? "checkmark-circle" : "alert-circle"} size={18} color={accountName ? C.mint : C.rose} />}
            <View style={{ flex: 1 }}>
              <Text style={styles.nameT}>{resolvingOne ? "Verifying…" : (accountName || "Not verified")}</Text>
              <Text style={styles.nameBank}>{bank.name}</Text>
            </View>
            <Pressable onPress={() => { setBank(null); setAccountName(""); }}><Text style={styles.change}>Change</Text></Pressable>
          </View>
        )}

        {bank && !!accountName && (
          <>
            <Text style={styles.label}>Amount</Text>
            <TextInput style={styles.input} value={amount} onChangeText={setAmount} keyboardType="number-pad"
              placeholder="Enter amount (min ₦100)" placeholderTextColor={C.muted} />
            {amount && Number(amount) >= 100
              ? <Text style={styles.feeLine}>+ {money(FEE)} fee  •  Total {money(total)}</Text>
              : <Text style={styles.minLine}>Minimum transfer is ₦100.</Text>}
            <Text style={styles.label}>Narration</Text>
            <TextInput style={styles.input} value={note} onChangeText={setNote} placeholder="Enter narration" placeholderTextColor={C.muted} maxLength={100} />
            <Pressable onPress={proceed} disabled={!valid} style={{ marginTop: 22, opacity: valid ? 1 : 0.5 }}>
              <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}><Text style={styles.ctaT}>Proceed</Text></LinearGradient>
            </Pressable>
          </>
        )}
      </ScrollView>

      <BankPickerSheet visible={pickerOpen} banks={banks} status={bankStat.banks} onClose={() => setPickerOpen(false)} onSelect={pickFromAll} />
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
  subhead: { color: C.muted, fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 },
  resolveRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  resolveT: { color: C.muted, fontSize: 12.5 },
  sugg: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 13, marginBottom: 8 },
  suggIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" },
  suggName: { color: C.text, fontSize: 14.5, fontWeight: "700", textTransform: "uppercase" },
  suggBank: { color: C.muted, fontSize: 12.5, marginTop: 2 },
  noMatch: { color: C.muted, fontSize: 13, marginBottom: 4 },
  seeAll: { paddingVertical: 12, alignItems: "center" },
  seeAllT: { color: C.muted, fontSize: 13 },
  nameCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "rgba(52,229,176,0.08)", borderWidth: 1, borderColor: "rgba(52,229,176,0.3)", borderRadius: 14, padding: 13, marginTop: 16 },
  nameT: { color: C.text, fontSize: 14.5, fontWeight: "700", textTransform: "uppercase" },
  nameBank: { color: C.muted, fontSize: 12.5, marginTop: 2 },
  change: { color: C.e1, fontSize: 13, fontWeight: "700" },
  feeLine: { color: C.muted, fontSize: 12.5, marginTop: 8 },
  minLine: { color: C.muted, fontSize: 12.5, marginTop: 8 },
  cta: { borderRadius: 15, paddingVertical: 16, alignItems: "center" },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
});

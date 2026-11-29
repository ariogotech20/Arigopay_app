import React, { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, ActivityIndicator, Modal, KeyboardAvoidingView, Platform, Share } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import * as Clipboard from "expo-clipboard";
import { GRAD, C, SHADOW } from "../../theme";
import { api } from "../../api/client";
import config from "../../../config";

const QUICK = [500, 1000, 2000, 5000, 10000, 20000];
const money = (n) => "₦" + Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default function FundScreen({ navigation }) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [payUrl, setPayUrl] = useState("");
  const startBal = useRef(null);
  const doneRef = useRef(false);
  const [va, setVa] = useState(null); // dedicated/virtual bank account
  const [tier2, setTier2] = useState(false);
  const [vaLoading, setVaLoading] = useState(true);

  useEffect(() => { api.balance().then((b) => { startBal.current = Number(b.balance || 0); }).catch(() => {}); }, []);

  // Load the dedicated account. If the user is Tier 2 but has none yet, generate
  // one (new Tier 2 users get their account on first visit); the admin/test
  // profile that already has one shows immediately.
  useEffect(() => {
    (async () => {
      const fetchVa = async () => {
        try {
          const r = await api.virtualAccount();
          const a = r.account || (Array.isArray(r.accounts) && r.accounts[0]);
          const num = a && (a.account_number || a.accountNumber);
          if (num) return { bank: a.bank_name || a.bank || "", number: String(num), name: a.account_name || a.accountName || "" };
        } catch (_) {}
        return null;
      };
      let acc = await fetchVa();
      if (acc) { setVa(acc); setTier2(true); setVaLoading(false); return; }
      let isT2 = false;
      try {
        const m = await api.me(); const x = m.user || m;
        isT2 = !!(x.is_tier2 || x.verified || x.is_verified || Number(x.tier) >= 2 || (x.kyc && (x.kyc.verified || x.kyc.status === "approved")));
      } catch (_) {}
      setTier2(isT2);
      if (isT2) { try { await api.generateVirtualAccount(); } catch (_) {} acc = await fetchVa(); if (acc) setVa(acc); }
      setVaLoading(false);
    })();
  }, []);

  const copyNum = async () => {
    if (!va?.number) return;
    try { await Clipboard.setStringAsync(String(va.number)); Alert.alert("Copied", "Account number copied."); } catch (_) {}
  };

  // Share the account details via the OS share sheet (WhatsApp, SMS, etc).
  const shareDetails = async () => {
    if (!va?.number) return;
    try {
      await Share.share({
        message: `Send money to my ArigoPay account:\n\nBank: ${va.bank || "-"}\nAccount Number: ${va.number}\nAccount Name: ${va.name || "-"}`,
      });
    } catch (_) {}
  };

  const [syncing, setSyncing] = useState(false);
  // Pull any deposits made to the dedicated account and credit them (works even
  // if the bank-transfer webhook was delayed). `silent` runs it quietly on open.
  const doSync = async (silent) => {
    setSyncing(true);
    try {
      const r = await api.syncDeposits();
      try { const b = await api.balance(); startBal.current = Number(b.balance || 0); } catch (_) {}
      if (!silent) Alert.alert("Checked", r.message || "We've checked for your latest transfer. If it went through, your balance is now updated.");
    } catch (e) {
      if (!silent) Alert.alert("Couldn't refresh", "Please try again in a moment.");
    } finally { setSyncing(false); }
  };

  // Auto-reconcile once when the dedicated account is shown.
  useEffect(() => { if (va?.number) doSync(true); }, [va?.number]);

  const start = async () => {
    if (!amount || Number(amount) < 100) return Alert.alert("Check the amount", "Minimum funding is ₦100.");
    setBusy(true);
    try {
      const r = await api.fundWallet(amount);
      if (!r.checkout_url) throw new Error("Could not start payment. Please try again.");
      doneRef.current = false;
      setPayUrl(r.checkout_url); // opens the in-app payment popup
    } catch (e) {
      Alert.alert("Couldn't start funding", e.message);
    } finally { setBusy(false); }
  };

  // Called when the payment popup returns to our callback URL, or is closed.
  const finishPayment = async () => {
    setPayUrl("");
    setChecking(true);
    const target = Number(amount);
    const base = startBal.current ?? 0;
    let credited = false;
    for (let i = 0; i < 6; i++) {
      await sleep(2500);
      try { const b = await api.balance(); if (Number(b.balance || 0) >= base + target - 1) { credited = true; break; } } catch (_) {}
    }
    setChecking(false);
    Alert.alert(
      credited ? "Wallet funded" : "Payment processing",
      credited ? `${money(target)} has been added to your wallet.` : "If your payment went through, your balance will update shortly.",
      [{ text: "OK", onPress: () => navigation.goBack() }]
    );
  };

  const onNav = (navState) => {
    const url = navState.url || "";
    // Backend callback is <web_url>/wallet — reaching it means payment finished.
    if (!doneRef.current && (url.startsWith(config.WEB_URL + "/wallet") || /\/wallet(\?|$)/.test(url.replace(config.WEB_URL, "")))) {
      doneRef.current = true;
      finishPayment();
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 200 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={styles.head}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          <Text style={styles.title}>Add Money</Text>
        </View>

        <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <Ionicons name="wallet" size={22} color="#fff" />
          <Text style={styles.heroT}>Top up your ArigoPay wallet</Text>
          <Text style={styles.heroS}>Choose a method below. Funds reflect automatically.</Text>
        </LinearGradient>

        {/* ---- Method 1: bank transfer to dedicated account ---- */}
        <View style={styles.methodHead}>
          <View style={styles.methodBadge}><Text style={styles.methodBadgeT}>1</Text></View>
          <Text style={styles.methodTitle}>Bank transfer</Text>
          {va ? <Text style={styles.methodTag}>Instant</Text> : null}
        </View>

        {/* dedicated account */}
        {va ? (
          <View style={styles.va}>
            <View style={styles.vaHead}>
              <View style={styles.vaIcon}><Ionicons name="business" size={16} color={C.e1} /></View>
              <View>
                <Text style={styles.vaTitle}>Your dedicated account</Text>
                <Text style={styles.vaSub}>Transfer here to top up instantly.</Text>
              </View>
            </View>
            <View style={styles.vaRow}><Text style={styles.vaK}>Bank</Text><Text style={styles.vaV}>{va.bank || "N/A"}</Text></View>
            <Pressable style={styles.vaRow} onPress={copyNum}>
              <Text style={styles.vaK}>Account number</Text>
              <View style={styles.vaNum}><Text style={styles.vaNumT}>{va.number}</Text><Ionicons name="copy-outline" size={15} color={C.e1} /></View>
            </Pressable>
            <View style={styles.vaRow}><Text style={styles.vaK}>Account name</Text><Text style={styles.vaV} numberOfLines={1}>{va.name || "N/A"}</Text></View>
            <View style={styles.vaActions}>
              <Pressable style={styles.vaAction} onPress={copyNum}>
                <Ionicons name="copy-outline" size={15} color={C.e1} /><Text style={styles.vaActionT}>Copy</Text>
              </Pressable>
              <View style={styles.vaActionDiv} />
              <Pressable style={styles.vaAction} onPress={shareDetails}>
                <Ionicons name="share-social-outline" size={15} color={C.e1} /><Text style={styles.vaActionT}>Share</Text>
              </Pressable>
            </View>
            <Pressable style={styles.vaRefresh} onPress={() => doSync(false)} disabled={syncing}>
              {syncing
                ? <ActivityIndicator size="small" color={C.e1} />
                : <><Ionicons name="refresh" size={15} color={C.e1} /><Text style={styles.vaRefreshT}>I've sent the money, refresh</Text></>}
            </Pressable>
          </View>
        ) : vaLoading ? (
          <View style={styles.vaSoft}><ActivityIndicator color={C.e1} /><Text style={styles.vaSoftT}>Loading your dedicated account…</Text></View>
        ) : tier2 ? (
          <View style={styles.vaSoft}>
            <Ionicons name="information-circle-outline" size={16} color={C.muted} />
            <Text style={styles.vaSoftT}>Your dedicated account is being set up. Check back shortly. You can fund with card below meanwhile.</Text>
          </View>
        ) : (
          <Pressable style={styles.vaUpgrade} onPress={() => navigation.navigate("Kyc")}>
            <View style={styles.vaIcon}><Ionicons name="shield-checkmark" size={18} color={C.e1} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.vaUpgradeT}>Get a dedicated account</Text>
              <Text style={styles.vaUpgradeS}>Complete Tier 2 verification to unlock a bank account for instant transfers.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={C.muted} />
          </Pressable>
        )}

        {/* ---- Method 2: debit card / USSD via secure checkout ---- */}
        <View style={[styles.methodHead, { marginTop: 24 }]}>
          <View style={styles.methodBadge}><Text style={styles.methodBadgeT}>2</Text></View>
          <Text style={styles.methodTitle}>Debit card or USSD</Text>
          <Text style={styles.methodTag}>Secured</Text>
        </View>

        <Text style={styles.label}>Amount</Text>
        <TextInput style={styles.input} value={amount} onChangeText={setAmount} keyboardType="number-pad"
          placeholder="₦ amount" placeholderTextColor={C.muted} />
        <Text style={styles.minHint}>Minimum ₦100</Text>
        <View style={styles.quickRow}>
          {QUICK.map((q) => (
            <Pressable key={q} onPress={() => setAmount(String(q))} style={[styles.quick, Number(amount) === q && styles.quickActive]}>
              <Text style={[styles.quickT, Number(amount) === q && { color: "#fff" }]}>₦{q.toLocaleString()}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable onPress={start} disabled={busy || checking} style={{ marginTop: 26, opacity: busy || checking ? 0.7 : 1 }}>
          <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaT}>Continue to payment</Text>}
          </LinearGradient>
        </Pressable>

        {checking && (
          <View style={styles.checking}><ActivityIndicator color={C.e1} /><Text style={styles.checkingT}>Confirming your payment…</Text></View>
        )}

        <Text style={styles.note}>You'll complete payment on a secure page. Your wallet updates automatically once payment is confirmed.</Text>

        <View style={styles.soon}>
          <Ionicons name="time-outline" size={14} color={C.muted} />
          <Text style={styles.soonT}>More funding options coming soon.</Text>
        </View>
      </ScrollView>

      {/* In-app payment popup */}
      <Modal visible={!!payUrl} animationType="slide" onRequestClose={() => { doneRef.current = true; finishPayment(); }}>
        <View style={{ flex: 1, backgroundColor: C.ink }}>
          <View style={styles.payHead}>
            <Text style={styles.payTitle}>Complete payment</Text>
            <Pressable onPress={() => { doneRef.current = true; finishPayment(); }} style={styles.payClose}><Ionicons name="close" size={20} color={C.text} /></Pressable>
          </View>
          {!!payUrl && (
            <WebView
              source={{ uri: payUrl }}
              onNavigationStateChange={onNav}
              startInLoadingState
              renderLoading={() => <View style={styles.wvLoad}><ActivityIndicator color={C.e1} size="large" /></View>}
              style={{ flex: 1, backgroundColor: "#fff" }}
            />
          )}
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "700" },
  hero: { borderRadius: 18, padding: 18, gap: 6 },
  heroT: { color: "#fff", fontSize: 15, fontWeight: "700", marginTop: 4 },
  heroS: { color: "rgba(255,255,255,0.85)", fontSize: 12, lineHeight: 17 },
  methodHead: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 22 },
  methodBadge: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.e1, alignItems: "center", justifyContent: "center" },
  methodBadgeT: { color: "#fff", fontSize: 12, fontWeight: "800" },
  methodTitle: { color: C.text, fontSize: 15, fontWeight: "800", flex: 1 },
  methodTag: { color: C.mint, fontSize: 11, fontWeight: "800", backgroundColor: "rgba(14,158,110,0.12)", paddingHorizontal: 9, paddingVertical: 3, borderRadius: 20, overflow: "hidden" },
  va: { backgroundColor: C.ink2, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, paddingTop: 14, marginTop: 12, ...SHADOW },
  vaActions: { flexDirection: "row", alignItems: "center" },
  vaAction: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 13 },
  vaActionT: { color: C.e1, fontSize: 13.5, fontWeight: "700" },
  vaActionDiv: { width: 1, alignSelf: "stretch", backgroundColor: C.line },
  minHint: { color: C.muted, fontSize: 12, marginTop: 7 },
  soon: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 16 },
  soonT: { color: C.muted, fontSize: 12 },
  vaHead: { flexDirection: "row", alignItems: "center", gap: 11, paddingBottom: 12 },
  vaIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" },
  vaTitle: { color: C.text, fontSize: 14.5, fontWeight: "800" },
  vaSub: { color: C.muted, fontSize: 11.5, marginTop: 1 },
  vaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.line },
  vaK: { color: C.muted, fontSize: 13 },
  vaV: { color: C.text, fontSize: 14, fontWeight: "600", flexShrink: 1, textAlign: "right" },
  vaNum: { flexDirection: "row", alignItems: "center", gap: 8 },
  vaNumT: { color: C.text, fontSize: 16, fontWeight: "800", letterSpacing: 1 },
  vaRefresh: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, borderTopWidth: 1, borderTopColor: C.line },
  vaRefreshT: { color: C.e1, fontSize: 13.5, fontWeight: "700" },
  vaSoft: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.ink3, borderRadius: 14, padding: 14, marginTop: 16 },
  vaSoftT: { flex: 1, color: C.muted, fontSize: 12, lineHeight: 17 },
  vaUpgrade: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 14, marginTop: 16, ...SHADOW },
  vaUpgradeT: { color: C.text, fontSize: 14.5, fontWeight: "800" },
  vaUpgradeS: { color: C.muted, fontSize: 11.5, marginTop: 2, lineHeight: 16 },
  orDivider: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 20 },
  hr: { flex: 1, height: 1, backgroundColor: C.line },
  orT: { color: C.muted, fontSize: 12 },
  label: { color: C.muted, fontSize: 12.5, marginTop: 20, marginBottom: 8 },
  input: { backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, color: C.text, fontSize: 18, fontWeight: "600" },
  quickRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  quick: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line },
  quickActive: { backgroundColor: C.e2, borderColor: C.e2 },
  quickT: { color: C.muted, fontSize: 13, fontWeight: "600" },
  cta: { borderRadius: 15, paddingVertical: 16, alignItems: "center" },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
  checking: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 18, justifyContent: "center" },
  checkingT: { color: C.muted, fontSize: 13 },
  note: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 22, textAlign: "center" },
  payHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingTop: 54, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  payTitle: { color: C.text, fontSize: 16, fontWeight: "700" },
  payClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.ink2, alignItems: "center", justifyContent: "center" },
  wvLoad: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
});

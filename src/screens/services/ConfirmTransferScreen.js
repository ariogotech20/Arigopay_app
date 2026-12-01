import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { GRAD, C } from "../../theme";
import { api } from "../../api/client";
import { money } from "../../utils/txn";
import { shareReceipt } from "../../utils/receipt";
import PinSheet from "../../components/PinSheet";
import FaceCheckModal from "../../components/FaceCheckModal";

const PIN_KEY = "arigo_txn_pin"; // device-encrypted, gated by biometrics for faster payments

function initials(name) {
  const p = String(name || "?").trim().split(/\s+/);
  return ((p[0]?.[0] || "") + (p[1]?.[0] || "")).toUpperCase() || "?";
}

export default function ConfirmTransferScreen({ navigation, route }) {
  const tx = route.params?.tx || {};
  const [method, setMethod] = useState("pin"); // "pin" | "biometric"
  const [pinOpen, setPinOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [face, setFace] = useState(null); // { pin, amount } while the face scan is open

  const charge = Number(tx.charge || 0);
  const total = Number(tx.amount || 0) + charge;
  const isService = tx.kind === "airtime" || tx.kind === "data";
  const toName = isService ? tx.phone : tx.recipientName;
  const subLine = tx.kind === "bank" ? `${tx.accountNumber} • ${tx.bankName}`
    : tx.kind === "airtime" ? String(tx.network || "").toUpperCase()
    : tx.kind === "data" ? `${tx.planName || ""}${tx.network ? " • " + String(tx.network).toUpperCase() : ""}`
    : (tx.recipientTarget || "");

  const execute = async (pin, faceToken) => {
    setBusy(true);
    const ft = faceToken ? { face_token: faceToken } : {};
    try {
      if (tx.kind === "bank") {
        const r = await api.bankTransfer({
          bank_code: tx.bankCode, account_number: tx.accountNumber, bank_name: tx.bankName,
          amount: Number(tx.amount), pin, narration: tx.narration || "", client_reference: "APPBNK-" + Date.now(), ...ft,
        });
        try { await api.saveBeneficiary({ name: tx.recipientName, account_number_or_phone: tx.accountNumber, service_type: "bank", bank_name: tx.bankName, bank_code: tx.bankCode }); } catch (_) {}
        const receipt = { reference: r.reference, amount: tx.amount, fee: tx.charge, status: r.transfer_status || "processing", category: "transfer_out",
          description: `Transfer to ${tx.recipientName}`, recipient_details: { name: tx.recipientName, account_number: tx.accountNumber, bank_name: tx.bankName }, created_at: new Date().toISOString() };
        await afterSuccess(pin, r.message || `${money(Number(tx.amount))} to ${tx.recipientName} is processing.`, receipt);
      } else if (tx.kind === "airtime") {
        const r = await api.buyAirtime({ network: tx.network, phone: tx.phone, amount: Number(tx.amount), pin });
        try { await api.saveBeneficiary({ name: tx.phone, account_number_or_phone: tx.phone, service_type: "airtime", network: tx.network }); } catch (_) {}
        const receipt = { reference: r.reference, amount: tx.amount, fee: 0, status: "successful", category: "airtime",
          description: `Airtime ${String(tx.network).toUpperCase()} • ${tx.phone}`, recipient_details: { name: tx.phone }, created_at: new Date().toISOString() };
        await afterSuccess(pin, r.message || `₦${tx.amount} airtime sent to ${tx.phone}.`, receipt);
      } else if (tx.kind === "data") {
        const r = await api.buyData({ network: tx.network, phone: tx.phone, plan_code: tx.planCode, pin });
        try { await api.saveBeneficiary({ name: tx.phone, account_number_or_phone: tx.phone, service_type: "data", network: tx.network }); } catch (_) {}
        const receipt = { reference: r.reference, amount: tx.amount, fee: 0, status: "successful", category: "data",
          description: `Data ${tx.planName || ""} • ${tx.phone}`, recipient_details: { name: tx.phone }, created_at: new Date().toISOString() };
        await afterSuccess(pin, r.message || `${tx.planName || "Data"} sent to ${tx.phone}.`, receipt);
      } else {
        const r = await api.transfer({ recipient: tx.recipientTarget, amount: Number(tx.amount), pin, narration: tx.narration || "", ...ft });
        try { await api.saveBeneficiary({ name: tx.recipientName, account_number_or_phone: tx.recipientTarget, service_type: "transfer" }); } catch (_) {}
        const receipt = { reference: r.reference, amount: tx.amount, fee: 0, status: "successful", category: "transfer_out",
          description: `Transfer to ${tx.recipientName}`, recipient_details: { name: tx.recipientName, wallet_number: tx.recipientTarget }, created_at: new Date().toISOString() };
        await afterSuccess(pin, r.message || `${money(Number(tx.amount))} sent to ${tx.recipientName}.`, receipt);
      }
    } catch (e) {
      setPinOpen(false);
      const msg = e.message || "Please try again.";
      if (e.data && e.data.face_required) {
        // Large transfer: quick live face scan, then send again with the one time face code.
        Alert.alert("Face check needed", msg, [
          { text: "Cancel", style: "cancel" },
          { text: "Continue", onPress: () => setFace({ pin, amount: e.data.face_amount || tx.amount }) },
        ]);
      } else if (/pin.*locked|locked.*pin/i.test(msg)) {
        Alert.alert("PIN locked", msg, [
          { text: "Later", style: "cancel" }, { text: "Reset PIN", onPress: () => navigation.navigate("ForgotPin") }]);
      } else if (/tier\s*2|kyc|verification/i.test(msg)) {
        Alert.alert("Verification required", "Bank transfers need Tier 2 KYC. Complete it now?", [
          { text: "Later", style: "cancel" }, { text: "Verify", onPress: () => navigation.navigate("Kyc") }]);
      } else Alert.alert("Couldn't complete", msg);
    } finally { setBusy(false); }
  };

  const afterSuccess = async (pin, message, receipt) => {
    setPinOpen(false);
    // Offer to enable fingerprint payments (store PIN in device keystore) if not already set.
    let hasStored = false;
    try { hasStored = !!(await SecureStore.getItemAsync(PIN_KEY)); } catch (_) {}
    const finish = () => navigation.replace("TransferSuccess", { receipt, tx, message });
    if (!hasStored) {
      try {
        const hw = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        if (hw && enrolled) {
          Alert.alert("Faster payments?", "Enable fingerprint/Face ID so you can approve future transfers without typing your PIN.", [
            { text: "Not now", style: "cancel", onPress: finish },
            { text: "Enable", onPress: async () => { try { await SecureStore.setItemAsync(PIN_KEY, String(pin)); } catch (_) {} finish(); } },
          ]);
          return;
        }
      } catch (_) {}
    }
    finish();
  };

  const proceed = async () => {
    if (method === "pin") { setPinOpen(true); return; }
    // biometric
    try {
      const hw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hw || !enrolled) { Alert.alert("Biometrics unavailable", "No fingerprint/Face ID set up on this device. Use your PIN instead."); setMethod("pin"); return; }
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: "Approve transfer", fallbackLabel: "Use PIN" });
      if (!res.success) return;
      const storedPin = await SecureStore.getItemAsync(PIN_KEY).catch(() => null);
      if (storedPin) { execute(storedPin); }
      else { Alert.alert("One time setup", "Enter your PIN once to turn on fingerprint payments.", [{ text: "OK", onPress: () => setPinOpen(true) }]); }
    } catch (e) { Alert.alert("Couldn't authenticate", "Please use your PIN."); setMethod("pin"); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 40 }}>
        <View style={styles.head}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          <Text style={styles.title}>{isService ? "Confirm Purchase" : "Confirm Transfer"}</Text>
        </View>

        <View style={styles.center}>
          <Text style={styles.sendLabel}>{isService ? "Pay" : "Send"}</Text>
          <Text style={styles.amount}>{money(tx.amount)}</Text>
          <Text style={styles.toLabel}>{isService ? "For" : "To"}</Text>
          <View style={styles.recip}>
            <View style={styles.avatar}>
              {isService
                ? <Ionicons name={tx.kind === "airtime" ? "phone-portrait" : "wifi"} size={16} color="#fff" />
                : <Text style={styles.avatarT}>{initials(toName)}</Text>}
            </View>
            <Text style={styles.recipName}>{toName || "N/A"}</Text>
          </View>
          <Text style={styles.recipSub}>{subLine}</Text>
        </View>

        <View style={styles.card}>
          <Row k="Source Account" v={tx.sourceAccount || "Wallet"} />
          <Row k={isService ? "Fee" : "Transfer Charge"} v={money(charge)} />
          <Row k="Total" v={money(total)} />
          {!!tx.narration && <Row k="Narration" v={tx.narration} last />}
        </View>

        <Text style={styles.choose}>Choose how you want to confirm transaction</Text>
        <AuthOption active={method === "pin"} onPress={() => setMethod("pin")} icon="lock-closed"
          title="Transaction PIN" sub="Use your transaction PIN to proceed" />
        <AuthOption active={method === "biometric"} onPress={() => setMethod("biometric")} icon="finger-print"
          title="Biometrics" sub="Use your fingerprint or Face ID to proceed" />

        <Pressable onPress={proceed} disabled={busy} style={{ marginTop: 20, opacity: busy ? 0.7 : 1 }}>
          <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
            <Text style={styles.ctaT}>Proceed</Text>
          </LinearGradient>
        </Pressable>
      </ScrollView>

      <FaceCheckModal visible={!!face} purpose="transfer" amount={face?.amount || 0}
        onClose={() => setFace(null)}
        onDone={(r) => { const p = face?.pin; setFace(null); if (p && r.face_token) execute(p, r.face_token); }} />

      <PinSheet visible={pinOpen} busy={busy} onClose={() => setPinOpen(false)} onSubmit={(pin) => execute(pin)}
        title="Enter transaction PIN" subtitle={`${money(tx.amount)} • ${toName || "N/A"}`} />
    </View>
  );
}

function Row({ k, v, last }) {
  return <View style={[styles.row, last && { borderBottomWidth: 0 }]}><Text style={styles.rowK}>{k}</Text><Text style={styles.rowV}>{v}</Text></View>;
}
function AuthOption({ active, onPress, icon, title, sub }) {
  return (
    <Pressable onPress={onPress} style={[styles.opt, active && styles.optActive]}>
      <View style={[styles.optIcon, active && { borderColor: C.e1 }]}><Ionicons name={icon} size={20} color={active ? C.e1 : C.muted} /></View>
      <View style={{ flex: 1 }}><Text style={styles.optT}>{title}</Text><Text style={styles.optS}>{sub}</Text></View>
      <Ionicons name={active ? "radio-button-on" : "radio-button-off"} size={20} color={active ? C.e1 : C.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 18, fontWeight: "800" },
  center: { alignItems: "center", paddingVertical: 14 },
  sendLabel: { color: C.muted, fontSize: 13 },
  amount: { color: C.text, fontSize: 32, fontWeight: "800", marginVertical: 4, letterSpacing: -0.5 },
  toLabel: { color: C.muted, fontSize: 13, marginTop: 6 },
  recip: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.e2, alignItems: "center", justifyContent: "center" },
  avatarT: { color: "#fff", fontWeight: "800", fontSize: 13 },
  recipName: { color: C.text, fontSize: 16, fontWeight: "700", textTransform: "uppercase" },
  recipSub: { color: C.muted, fontSize: 13, marginTop: 6 },
  card: { backgroundColor: C.ink2, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, marginTop: 18 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line, gap: 14 },
  rowK: { color: C.muted, fontSize: 13 },
  rowV: { color: C.text, fontSize: 14, fontWeight: "700", flexShrink: 1, textAlign: "right" },
  choose: { color: C.muted, fontSize: 13, marginTop: 22, marginBottom: 12 },
  opt: { flexDirection: "row", alignItems: "center", gap: 13, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 15, padding: 14, marginBottom: 12 },
  optActive: { borderColor: C.e1, backgroundColor: "rgba(22,103,224,0.06)" },
  optIcon: { width: 44, height: 44, borderRadius: 13, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  optT: { color: C.text, fontSize: 15, fontWeight: "700" },
  optS: { color: C.muted, fontSize: 12, marginTop: 2 },
  cta: { borderRadius: 15, paddingVertical: 16, alignItems: "center" },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
});

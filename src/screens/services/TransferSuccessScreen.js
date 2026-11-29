import React from "react";
import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C, SHADOW } from "../../theme";
import { money } from "../../utils/txn";
import { shareReceipt } from "../../utils/receipt";

// Shown right after a successful transfer / purchase. Carries the receipt (for
// share + view) and the original tx (for one-tap repeat, which re-opens the
// confirm screen so the PIN is still required — no silent double-send).
export default function TransferSuccessScreen({ navigation, route }) {
  const { receipt = {}, tx = {}, message = "" } = route.params || {};
  const processing = String(receipt.status || "").toLowerCase().includes("process");
  const toName = tx.recipientName || tx.phone || receipt?.recipient_details?.name || "N/A";

  const repeat = () => navigation.replace("ConfirmTransfer", { tx });
  const share = () => shareReceipt(receipt).catch(() => {});
  const done = () => navigation.popToTop();

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 70, paddingBottom: 40, alignItems: "center" }}>
        <View style={[styles.tick, processing && { backgroundColor: "rgba(245,185,66,0.14)" }]}>
          <Ionicons name={processing ? "time" : "checkmark"} size={40} color={processing ? "#E29400" : C.mint} />
        </View>
        <Text style={styles.title}>{processing ? "Transfer processing" : "Transfer successful"}</Text>
        <Text style={styles.amount}>{money(tx.amount || receipt.amount)}</Text>
        <Text style={styles.msg}>{message || `To ${toName}`}</Text>

        <View style={styles.card}>
          <Row k="Recipient" v={toName} />
          {!!(tx.bankName || receipt?.recipient_details?.bank_name) && <Row k="Bank" v={tx.bankName || receipt.recipient_details.bank_name} />}
          {!!(tx.accountNumber || receipt?.recipient_details?.account_number) && <Row k="Account" v={tx.accountNumber || receipt.recipient_details.account_number} />}
          {!!receipt.reference && <Row k="Reference" v={receipt.reference} />}
          <Row k="Status" v={receipt.status || "successful"} last />
        </View>

        <Pressable onPress={share} style={{ width: "100%", marginTop: 22 }}>
          <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
            <Ionicons name="share-outline" size={18} color="#fff" />
            <Text style={styles.ctaT}>Share receipt</Text>
          </LinearGradient>
        </Pressable>

        <Pressable onPress={repeat} style={styles.ghost}>
          <Ionicons name="repeat" size={18} color={C.e1} />
          <Text style={styles.ghostT}>Repeat transfer</Text>
        </Pressable>

        <Pressable onPress={done} style={styles.done}><Text style={styles.doneT}>Done</Text></Pressable>
      </ScrollView>
    </View>
  );
}

function Row({ k, v, last }) {
  return <View style={[styles.row, last && { borderBottomWidth: 0 }]}><Text style={styles.rowK}>{k}</Text><Text style={styles.rowV} numberOfLines={1}>{String(v)}</Text></View>;
}

const styles = StyleSheet.create({
  tick: { width: 86, height: 86, borderRadius: 43, backgroundColor: "rgba(14,158,110,0.14)", alignItems: "center", justifyContent: "center", marginBottom: 18 },
  title: { color: C.text, fontSize: 20, fontWeight: "800" },
  amount: { color: C.text, fontSize: 32, fontWeight: "800", marginTop: 10, letterSpacing: -0.5 },
  msg: { color: C.muted, fontSize: 13.5, marginTop: 8, textAlign: "center", maxWidth: "85%", lineHeight: 19 },
  card: { width: "100%", backgroundColor: C.ink2, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, marginTop: 22, ...SHADOW },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  rowK: { color: C.muted, fontSize: 13 },
  rowV: { color: C.text, fontSize: 14, fontWeight: "700", flexShrink: 1, textAlign: "right" },
  cta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 15, paddingVertical: 16 },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
  ghost: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", borderRadius: 15, paddingVertical: 15, marginTop: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line },
  ghostT: { color: C.e1, fontSize: 15, fontWeight: "700" },
  done: { paddingVertical: 16, marginTop: 6 },
  doneT: { color: C.muted, fontSize: 15, fontWeight: "600" },
});

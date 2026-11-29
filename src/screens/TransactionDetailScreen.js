import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C } from "../theme";
import { api } from "../api/client";
import { money, isInbound as isIn, cleanDesc, statusDesc, cleanProvider } from "../utils/txn";
import ReceiptShareModal from "../components/ReceiptShareModal";

function fmtDate(d) {
  const dt = new Date(String(d || "").replace(" ", "T"));
  return isNaN(dt) ? String(d || "N/A") : dt.toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function statusColor(s) {
  s = String(s || "").toLowerCase();
  if (["success", "completed", "posted", "successful"].includes(s)) return C.mint;
  if (["failed", "reversed", "declined"].includes(s)) return C.rose;
  return "#F5B942"; // pending
}
function pretty(v) { return String(v || "").replace(/_/g, " "); }
function readableRecipient(v) {
  if (!v) return null;
  if (typeof v === "object") return v.name || v.wallet_number || v.account_number || null;
  const s = String(v);
  if (s.trim().startsWith("{")) {
    try { const o = JSON.parse(s); return o.name || o.wallet_number || o.account_number || null; }
    catch (_) { return s; }
  }
  return s;
}

export default function TransactionDetailScreen({ route, navigation }) {
  const { reference, txn: passed } = route.params || {};
  const [txn, setTxn] = useState(passed || null);
  const [loading, setLoading] = useState(!passed);
  const [shareOpen, setShareOpen] = useState(false);

  // Load the transaction, and if a transfer is still pending, ask the server to
  // verify it with the gateway (the /transfer/status endpoint runs the same
  // checkTransferStatus the web uses, which settles the row), then re-read it —
  // so the app shows "completed" instead of staying stuck on "pending".
  useEffect(() => {
    if (!reference) return;
    let alive = true, tries = 0, timer;
    const settledStates = ["success", "successful", "completed", "posted", "failed", "reversed", "declined"];
    const looksTransfer = (t) =>
      /transfer|bank/i.test(String(t?.type || "")) || /transfer/i.test(String(t?.category || ""));
    const poll = async () => {
      try {
        // For a pending transfer, trigger the server-side gateway verification first.
        const cur = txn || {};
        const st0 = String(cur.status || "").toLowerCase();
        if (looksTransfer(cur) && (st0 === "" || !settledStates.includes(st0))) {
          try { await api.transferStatus(reference); } catch (_) {}
        }
        const r = await api.transaction(reference);
        if (alive && r.transaction) setTxn(r.transaction);
        const st = String(r?.transaction?.status || "").toLowerCase();
        if (alive && !settledStates.includes(st) && tries < 5) { tries++; timer = setTimeout(poll, 4000); }
      } catch (_) {}
      finally { if (alive) setLoading(false); }
    };
    poll();
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, [reference]);

  if (loading && !txn) {
    return <View style={{ flex: 1, backgroundColor: C.ink, justifyContent: "center" }}><ActivityIndicator color={C.e1} /></View>;
  }

  const inbound = isIn(txn);

  // Build a "repeat this transaction" target — prefilled so the user only has to
  // confirm. Only offered for outbound service purchases we can safely prefill.
  const repeatTarget = () => {
    const t = String(txn?.type || txn?.category || "").toLowerCase();
    const net = String(txn?.network || "").toLowerCase();
    const recipient = typeof txn?.recipient === "string" ? txn.recipient : "";
    if (t.includes("airtime")) return ["Airtime", { repeat: { network: net, phone: recipient, amount: String(txn?.amount || "") } }];
    if (t.includes("data")) return ["Data", { repeat: { network: net, phone: recipient, planCode: txn?.plan_code || "" } }];
    if (t.includes("bank") || t.includes("transfer")) {
      let rd = txn?.recipient_details;
      if (typeof rd === "string" && rd.trim().startsWith("{")) { try { rd = JSON.parse(rd); } catch (_) { rd = null; } }
      const account = (rd && (rd.account_number || rd.account)) || recipient;
      if (account) return ["BankTransfer", { prefill: {
        account: String(account),
        bank: rd && (rd.bank_name || rd.bank_code) ? { name: rd.bank_name || "Bank", code: rd.bank_code || "" } : undefined,
        name: rd && rd.name ? rd.name : undefined,
      } }];
    }
    return null;
  };
  const repeat = repeatTarget();

  const rows = [
    ["Reference", txn?.reference],
    ["Type", pretty(txn?.type)],
    ["Category", pretty(txn?.category)],
    ["Fee", txn?.fee != null ? money(txn.fee) : null],
    ["Total", txn?.total_amount != null ? money(txn.total_amount) : null],
    ["Balance after", txn?.balance_after != null && Number(txn.balance_after) > 0 ? money(txn.balance_after) : null],
    ["Payment method", pretty(txn?.payment_method)],
    ["Provider", cleanProvider(txn?.provider_name)],
    [inbound ? "From" : "Recipient", readableRecipient(txn?.recipient_details)],
    ["Date", fmtDate(txn?.created_at)],
  ].filter(([, v]) => v != null && String(v).trim() !== "" && String(v) !== "N/A" || false);

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <View style={styles.topbar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
        <Text style={styles.title}>Transaction</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <View style={styles.hero}>
          <View style={[styles.bigIcon, { backgroundColor: inbound ? "rgba(52,229,176,0.13)" : "rgba(255,107,139,0.12)" }]}>
            <Ionicons name={inbound ? "arrow-down" : "arrow-up"} size={26} color={inbound ? C.mint : C.rose} />
          </View>
          <Text style={[styles.amount, { color: inbound ? C.mint : C.text }]}>
            {inbound ? "+" : "−"}{money(txn?.amount)}
          </Text>
          <Text style={styles.desc}>{statusDesc(txn?.description || pretty(txn?.type) || "Transaction", txn?.status)}</Text>
          <View style={[styles.badge, { backgroundColor: statusColor(txn?.status) + "22" }]}>
            <View style={[styles.dot, { backgroundColor: statusColor(txn?.status) }]} />
            <Text style={[styles.badgeT, { color: statusColor(txn?.status) }]}>{pretty(txn?.status) || "pending"}</Text>
          </View>
        </View>

        <View style={styles.card}>
          {rows.map(([k, v], i) => (
            <View key={k} style={[styles.detailRow, i === rows.length - 1 && { borderBottomWidth: 0 }]}>
              <Text style={styles.k}>{k}</Text>
              <Text style={styles.v} numberOfLines={2}>{String(v)}</Text>
            </View>
          ))}
        </View>

        <Pressable onPress={() => setShareOpen(true)} style={{ marginTop: 20 }}>
          <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.share}>
            <Ionicons name="share-outline" size={18} color="#fff" />
            <Text style={styles.shareT}>Share receipt</Text>
          </LinearGradient>
        </Pressable>

        {repeat && (
          <Pressable onPress={() => navigation.navigate(repeat[0], repeat[1])} style={styles.repeat}>
            <Ionicons name="repeat" size={18} color={C.e1} />
            <Text style={styles.repeatT}>Repeat transaction</Text>
          </Pressable>
        )}

        <Text style={styles.foot}>Keep this reference for any enquiry about this transaction.</Text>
      </ScrollView>

      <ReceiptShareModal visible={shareOpen} txn={txn} onClose={() => setShareOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  topbar: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingTop: 56, paddingBottom: 6 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "700" },
  hero: { alignItems: "center", paddingVertical: 24, gap: 10 },
  bigIcon: { width: 58, height: 58, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  amount: { fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  desc: { color: C.text, fontSize: 14, textAlign: "center", textTransform: "capitalize", maxWidth: "85%" },
  badge: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, marginTop: 2 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  badgeT: { fontSize: 12.5, fontWeight: "700", textTransform: "capitalize" },
  card: { backgroundColor: C.ink2, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, marginTop: 8 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  k: { color: C.muted, fontSize: 13, flexShrink: 0 },
  v: { color: C.text, fontSize: 13.5, fontWeight: "500", flex: 1, textAlign: "right" },
  share: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 15, paddingVertical: 15 },
  shareT: { color: "#fff", fontSize: 15, fontWeight: "700" },
  repeat: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 15, paddingVertical: 14, marginTop: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line },
  repeatT: { color: C.e1, fontSize: 15, fontWeight: "700" },
  foot: { color: C.muted, fontSize: 11.5, textAlign: "center", marginTop: 20, lineHeight: 17 },
});

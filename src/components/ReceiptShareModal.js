import React, { useRef, useState } from "react";
import { Modal, View, Text, Pressable, StyleSheet, ActivityIndicator, ScrollView } from "react-native";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C } from "../theme";
import { money, isInbound, statusDesc } from "../utils/txn";
import { shareReceipt } from "../utils/receipt"; // PDF/print fallback

function fmt(d) {
  const dt = new Date(String(d || "").replace(" ", "T"));
  return isNaN(dt) ? String(d || "N/A") : dt.toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function party(v) {
  if (!v) return null;
  if (typeof v === "object") return v.name || v.wallet_number || v.account_number || null;
  const s = String(v);
  if (s.trim().startsWith("{")) { try { const o = JSON.parse(s); return o.name || o.wallet_number || o.account_number || null; } catch (_) { return s; } }
  return s;
}

// Shows a clean, branded receipt card and shares it as a PNG image via the
// native share sheet (WhatsApp, etc.). Falls back to the PDF flow if the
// device can't capture or share an image.
export default function ReceiptShareModal({ visible, txn, onClose }) {
  const shotRef = useRef(null);
  const [busy, setBusy] = useState(false);
  if (!txn) return null;

  const inbound = isInbound(txn);
  const st = String(txn.status || "successful");
  const ok = ["success", "successful", "completed", "posted"].includes(st.toLowerCase());
  const statusColor = ok ? "#0a8f5f" : /fail|revers|declin/i.test(st) ? "#b3203f" : "#b8860b";
  const recipient = party(txn.recipient_details) || txn.recipientName || null;

  const rows = [
    ["Reference", txn.reference],
    ["Status", st],
    [inbound ? "From" : "Recipient", recipient],
    ["Description", statusDesc(txn.description || txn.type, st)],
    ["Fee", txn.fee != null ? money(txn.fee) : null],
    ["Date", fmt(txn.created_at || txn.date)],
  ].filter(([, v]) => v != null && String(v).trim() !== "");

  const shareImage = async () => {
    setBusy(true);
    try {
      const uri = await captureRef(shotRef, { format: "png", quality: 1, result: "tmpfile" });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Share receipt" });
      } else {
        await shareReceipt(txn); // fallback
      }
    } catch (e) {
      try { await shareReceipt(txn); } catch (_) {}
    } finally { setBusy(false); }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            {/* This white card is what gets captured as the shared image. */}
            <View ref={shotRef} collapsable={false} style={styles.card}>
              <Text style={styles.brand}>Arigo Pay</Text>
              <Text style={styles.cardSub}>Transaction Receipt</Text>
              <Text style={[styles.amt, { color: inbound ? "#0a8f5f" : "#12182b" }]}>{(inbound ? "+" : "−") + money(txn.amount)}</Text>
              <View style={[styles.badge, { backgroundColor: statusColor + "1a" }]}>
                <Text style={[styles.badgeT, { color: statusColor }]}>{st}</Text>
              </View>
              <View style={styles.table}>
                {rows.map(([k, v], i) => (
                  <View key={k} style={[styles.row, i === rows.length - 1 && { borderBottomWidth: 0 }]}>
                    <Text style={styles.k}>{k}</Text>
                    <Text style={[styles.v, k === "Reference" && styles.ref]} numberOfLines={2}>{String(v)}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.foot}>Generated from the Arigo Pay app.{"\n"}Keep this reference for any enquiry about this transaction.</Text>
            </View>
          </ScrollView>

          <View style={styles.actions}>
            <Pressable style={styles.secondary} onPress={onClose}><Text style={styles.secondaryT}>Close</Text></Pressable>
            <Pressable style={{ flex: 1 }} onPress={shareImage} disabled={busy}>
              <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primary}>
                {busy ? <ActivityIndicator color="#fff" /> : (
                  <View style={styles.primaryInner}>
                    <Ionicons name="share-social" size={18} color="#fff" />
                    <Text style={styles.primaryT}>Share as image</Text>
                  </View>
                )}
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: { backgroundColor: C.ink2, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 28, maxHeight: "92%" },
  card: { backgroundColor: "#fff", borderRadius: 16, padding: 22 },
  brand: { fontSize: 22, fontWeight: "800", color: "#1667E0" },
  cardSub: { color: "#6b7794", fontSize: 12, marginTop: 2 },
  amt: { fontSize: 32, fontWeight: "800", marginTop: 18 },
  badge: { alignSelf: "flex-start", paddingVertical: 5, paddingHorizontal: 12, borderRadius: 20, marginTop: 8 },
  badgeT: { fontSize: 12.5, fontWeight: "700", textTransform: "capitalize" },
  table: { marginTop: 20 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#eef1f7" },
  k: { color: "#6b7794", fontSize: 13, flexShrink: 0 },
  v: { color: "#12182b", fontSize: 13.5, fontWeight: "600", flex: 1, textAlign: "right", textTransform: "capitalize" },
  ref: { textTransform: "none", color: "#8a97b8", fontSize: 12 },
  foot: { color: "#8a97b8", fontSize: 10.5, lineHeight: 16, textAlign: "center", marginTop: 20 },
  actions: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingTop: 14 },
  secondary: { paddingVertical: 15, paddingHorizontal: 20, borderRadius: 15, backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line },
  secondaryT: { color: C.text, fontWeight: "700", fontSize: 15 },
  primary: { borderRadius: 15, paddingVertical: 16, alignItems: "center" },
  primaryInner: { flexDirection: "row", alignItems: "center", gap: 8 },
  primaryT: { color: "#fff", fontSize: 15, fontWeight: "700" },
});

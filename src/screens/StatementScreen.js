import React, { useState, useCallback, useMemo } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator, Alert, Platform } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Print from "expo-print";
import DateTimePicker from "@react-native-community/datetimepicker";
import { GRAD, C } from "../theme";
import { api } from "../api/client";
import { cleanDesc } from "../utils/txn";

const RANGES = [
  { key: "month", label: "This month" },
  { key: "30", label: "Last 30 days" },
  { key: "90", label: "Last 3 months" },
  { key: "all", label: "All time" },
  { key: "custom", label: "Custom" },
];
const money = (n) => "₦" + Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const iso = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const fmtD = (d) => new Date(d).toLocaleDateString("en-NG", { day: "2-digit", month: "short", year: "numeric" });

function rangeDates(range, from, to) {
  const today = new Date();
  if (range === "custom") return { from: iso(from), to: iso(to) };
  if (range === "month") return { from: iso(new Date(today.getFullYear(), today.getMonth(), 1)), to: iso(today) };
  if (range === "30") return { from: iso(new Date(Date.now() - 30 * 864e5)), to: iso(today) };
  if (range === "90") return { from: iso(new Date(Date.now() - 90 * 864e5)), to: iso(today) };
  return { from: "2000-01-01", to: iso(today) };
}

export default function StatementScreen({ navigation }) {
  const [range, setRange] = useState("month");
  const [from, setFrom] = useState(new Date(Date.now() - 30 * 864e5));
  const [to, setTo] = useState(new Date());
  const [picker, setPicker] = useState("");
  const [data, setData] = useState(null); // { html, summary, transactions }
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  const { from: f, to: t } = useMemo(() => rangeDates(range, from, to), [range, from, to]);

  const load = useCallback(async () => {
    setLoading(true);
    try { const r = await api.statement(f, t); setData(r); }
    catch (e) { setData(null); Alert.alert("Couldn't load statement", e.message); }
    finally { setLoading(false); }
  }, [f, t]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const s = data?.summary;
  const txns = data?.transactions || [];

  const download = async () => {
    if (!data?.html) return;
    setBusy("dl");
    try { await Print.printAsync({ html: data.html }); }
    catch (e) { if (!/cancel/i.test(e?.message || "")) Alert.alert("Couldn't open", e.message || "Try again."); }
    finally { setBusy(""); }
  };
  const email = async () => {
    setBusy("em");
    try { const r = await api.emailStatement(f, t); Alert.alert("Sent", r.message || "Statement emailed."); }
    catch (e) { Alert.alert("Couldn't email", e.message); }
    finally { setBusy(""); }
  };

  const onPickDate = (event, selected) => {
    const which = picker;
    if (Platform.OS !== "ios") setPicker("");
    if (event?.type === "dismissed" || !selected) return;
    if (which === "from") setFrom(selected); else if (which === "to") setTo(selected);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <View style={styles.head}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
        <Text style={styles.title}>Account Statement</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 6, paddingBottom: 40 }}>
        <View style={styles.tabs}>
          {RANGES.map((r) => (
            <Pressable key={r.key} onPress={() => setRange(r.key)} style={[styles.tab, range === r.key && styles.tabActive]}>
              <Text style={[styles.tabT, range === r.key && { color: "#fff" }]}>{r.label}</Text>
            </Pressable>
          ))}
        </View>

        {range === "custom" && (
          <View style={styles.customRow}>
            <Pressable style={styles.dateBtn} onPress={() => setPicker("from")}><Text style={styles.dateLabel}>From</Text><Text style={styles.dateVal}>{fmtD(from)}</Text></Pressable>
            <Pressable style={styles.dateBtn} onPress={() => setPicker("to")}><Text style={styles.dateLabel}>To</Text><Text style={styles.dateVal}>{fmtD(to)}</Text></Pressable>
          </View>
        )}
        {!!picker && <DateTimePicker value={picker === "from" ? from : to} mode="date" maximumDate={new Date()} onChange={onPickDate} />}

        {/* summary cards — match the web statement */}
        <View style={styles.cardRow}>
          <View style={styles.sCard}><Text style={styles.sLabel}>Opening balance</Text><Text style={styles.sVal}>{money(s?.opening_balance)}</Text></View>
          <View style={styles.sCard}><Text style={styles.sLabel}>Closing balance</Text><Text style={[styles.sVal, { color: C.e1 }]}>{money(s?.closing_balance)}</Text></View>
        </View>
        <View style={styles.cardRow}>
          <View style={styles.sCard}><Text style={styles.sLabel}>Total inflow</Text><Text style={[styles.sVal, { color: C.mint }]}>+{money(s?.total_credit)}</Text></View>
          <View style={styles.sCard}><Text style={styles.sLabel}>Total outflow</Text><Text style={[styles.sVal, { color: C.rose }]}>−{money(s?.total_debit)}</Text></View>
        </View>
        <Text style={styles.count}>{s?.transaction_count || 0} record{(s?.transaction_count || 0) === 1 ? "" : "s"} • {s?.period?.label || ""}</Text>

        <View style={styles.btnRow}>
          <Pressable onPress={download} disabled={!!busy || loading || !data} style={[styles.half, { opacity: busy || loading || !data ? 0.6 : 1 }]}>
            <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
              {busy === "dl" ? <ActivityIndicator color="#fff" /> : <View style={styles.ctaInner}><Ionicons name="download-outline" size={17} color="#fff" /><Text style={styles.ctaT}>Download</Text></View>}
            </LinearGradient>
          </Pressable>
          <Pressable onPress={email} disabled={!!busy || loading || !data} style={[styles.half, { opacity: busy || loading || !data ? 0.6 : 1 }]}>
            <View style={styles.ctaOutline}>
              {busy === "em" ? <ActivityIndicator color={C.e1} /> : <View style={styles.ctaInner}><Ionicons name="mail-outline" size={17} color={C.e1} /><Text style={[styles.ctaT, { color: C.e1 }]}>Email</Text></View>}
            </View>
          </Pressable>
        </View>

        <Text style={styles.section}>Preview</Text>
        {loading ? <ActivityIndicator color={C.e1} style={{ marginTop: 24 }} />
          : txns.length === 0 ? <Text style={styles.empty}>No transactions in this period.</Text>
          : txns.slice(0, 40).map((t, i) => {
            const inbound = !!t.credit_amount;
            return (
              <View key={t.reference || i} style={styles.row}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.rTitle} numberOfLines={1}>{cleanDesc(t.description || t.type)}</Text>
                  <Text style={styles.rMeta}>{t.date_time} • Bal {money(t.balance_raw)}</Text>
                </View>
                <Text style={[styles.rAmt, { color: inbound ? C.mint : C.rose }]}>{inbound ? "+₦" + t.credit_amount : "−₦" + t.debit_amount}</Text>
              </View>
            );
          })}
        {txns.length > 40 && <Text style={styles.more}>+{txns.length - 40} more in the PDF</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingTop: 56, paddingBottom: 6 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "700" },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tab: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line },
  tabActive: { backgroundColor: C.e2, borderColor: C.e2 },
  tabT: { color: C.muted, fontSize: 13, fontWeight: "600" },
  customRow: { flexDirection: "row", gap: 12, marginTop: 12 },
  dateBtn: { flex: 1, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12 },
  dateLabel: { color: C.muted, fontSize: 11 },
  dateVal: { color: C.text, fontSize: 14, fontWeight: "600", marginTop: 3 },
  cardRow: { flexDirection: "row", gap: 12, marginTop: 12 },
  sCard: { flex: 1, backgroundColor: C.ink2, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14 },
  sLabel: { color: C.muted, fontSize: 11.5 },
  sVal: { fontSize: 17, fontWeight: "800", marginTop: 4, color: C.text },
  count: { color: C.muted, fontSize: 12, marginTop: 12 },
  btnRow: { flexDirection: "row", gap: 12, marginTop: 16 },
  half: { flex: 1 },
  cta: { borderRadius: 15, paddingVertical: 15, alignItems: "center" },
  ctaOutline: { borderRadius: 15, paddingVertical: 15, alignItems: "center", borderWidth: 1, borderColor: C.e1, backgroundColor: "rgba(22,103,224,0.08)" },
  ctaInner: { flexDirection: "row", alignItems: "center", gap: 8 },
  ctaT: { color: "#fff", fontSize: 15, fontWeight: "700" },
  section: { color: C.text, fontSize: 14, fontWeight: "700", marginTop: 24, marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  rTitle: { color: C.text, fontSize: 14, fontWeight: "500", textTransform: "capitalize" },
  rMeta: { color: C.muted, fontSize: 11.5, marginTop: 2 },
  rAmt: { fontSize: 14, fontWeight: "700" },
  empty: { color: C.muted, textAlign: "center", marginTop: 30 },
  more: { color: C.muted, fontSize: 12, textAlign: "center", marginTop: 14 },
});

import React, { useState, useCallback, useMemo } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, RefreshControl, ActivityIndicator, TextInput } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { api } from "../api/client";
import { money, isInbound as isIn, sortNewest, cleanDesc, statusDesc } from "../utils/txn";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "in", label: "Money in" },
  { key: "out", label: "Money out" },
];

function dayLabel(d) {
  if (!d) return "";
  const dt = new Date(String(d).replace(" ", "T"));
  if (isNaN(dt)) return String(d).slice(0, 10);
  const today = new Date();
  const y = new Date(); y.setDate(today.getDate() - 1);
  const same = (a, b) => a.toDateString() === b.toDateString();
  if (same(dt, today)) return "Today";
  if (same(dt, y)) return "Yesterday";
  return dt.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}
function timeLabel(d) {
  const dt = new Date(String(d || "").replace(" ", "T"));
  return isNaN(dt) ? "" : dt.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
}

export default function HistoryScreen({ navigation }) {
  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const t = await api.transactions();
      setTxns(sortNewest(t.transactions || []));
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = useMemo(() => {
    let list = txns;
    if (filter === "in") list = list.filter(isIn);
    if (filter === "out") list = list.filter((t) => !isIn(t));
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter((t) =>
        String(t.description || "").toLowerCase().includes(s) ||
        String(t.reference || "").toLowerCase().includes(s) ||
        String(t.type || "").toLowerCase().includes(s)
      );
    }
    return list;
  }, [txns, filter, q]);

  // group by day
  const groups = useMemo(() => {
    const map = [];
    let cur = null;
    filtered.forEach((t) => {
      const lbl = dayLabel(t.created_at);
      if (!cur || cur.label !== lbl) { cur = { label: lbl, items: [] }; map.push(cur); }
      cur.items.push(t);
    });
    return map;
  }, [filtered]);

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <View style={styles.topbar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
        <Text style={styles.title}>Transactions</Text>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={16} color={C.muted} />
        <TextInput style={styles.search} value={q} onChangeText={setQ} placeholder="Search description or reference"
          placeholderTextColor={C.muted} />
        {!!q && <Pressable onPress={() => setQ("")}><Ionicons name="close-circle" size={16} color={C.muted} /></Pressable>}
      </View>

      <View style={styles.tabs}>
        {FILTERS.map((f) => (
          <Pressable key={f.key} onPress={() => setFilter(f.key)} style={[styles.tab, filter === f.key && styles.tabActive]}>
            <Text style={[styles.tabT, filter === f.key && { color: "#fff" }]}>{f.label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 6, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.e1} />}>
        {loading ? <ActivityIndicator color={C.e1} style={{ marginTop: 40 }} />
          : err ? <Text style={styles.err}>{err}</Text>
          : groups.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="receipt-outline" size={34} color={C.muted} />
              <Text style={styles.emptyT}>{q || filter !== "all" ? "No matching transactions." : "No transactions yet."}</Text>
            </View>
          ) : groups.map((g) => (
            <View key={g.label}>
              <Text style={styles.dayHead}>{g.label}</Text>
              {g.items.map((t, i) => {
                const inbound = isIn(t);
                return (
                  <Pressable key={t.reference || i} style={styles.row}
                    onPress={() => navigation.navigate("TxnDetail", { reference: t.reference, txn: t })}>
                    <View style={[styles.icon, { backgroundColor: inbound ? "rgba(52,229,176,0.13)" : "rgba(255,107,139,0.12)" }]}>
                      <Ionicons name={inbound ? "arrow-down" : "arrow-up"} size={16} color={inbound ? C.mint : C.rose} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {statusDesc(t.description || (t.type ? String(t.type).replace(/_/g, " ") : "Transaction"), t.status)}
                      </Text>
                      <Text style={styles.rowMeta}>{timeLabel(t.created_at)} • {t.status}</Text>
                    </View>
                    <Text style={[styles.amt, { color: inbound ? C.mint : C.text }]}>
                      {inbound ? "+" : "−"}{money(t.amount)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topbar: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingTop: 56, paddingBottom: 6 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "700" },
  searchWrap: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 20, marginTop: 12, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 13, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line },
  search: { flex: 1, color: C.text, fontSize: 14, padding: 0 },
  tabs: { flexDirection: "row", gap: 8, paddingHorizontal: 20, marginTop: 12, marginBottom: 4 },
  tab: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line },
  tabActive: { backgroundColor: C.e2, borderColor: C.e2 },
  tabT: { color: C.muted, fontSize: 13, fontWeight: "600" },
  dayHead: { color: C.muted, fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 18, marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  icon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  rowTitle: { color: C.text, fontSize: 14, fontWeight: "500", textTransform: "capitalize" },
  rowMeta: { color: C.muted, fontSize: 11.5, marginTop: 2, textTransform: "capitalize" },
  amt: { fontSize: 14, fontWeight: "700" },
  err: { color: C.rose, marginTop: 24, textAlign: "center" },
  empty: { alignItems: "center", paddingVertical: 50, gap: 8 },
  emptyT: { color: C.muted, fontSize: 14 },
});

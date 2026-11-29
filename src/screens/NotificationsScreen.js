import React, { useState, useCallback } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, RefreshControl, ActivityIndicator } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { C, SHADOW } from "../theme";
import { api } from "../api/client";

// Icon + accent per notification kind (brand-safe — no provider names).
const KIND_META = {
  credit:   { icon: "arrow-down",   bg: "rgba(14,158,110,0.12)",  fg: C.mint },
  received: { icon: "arrow-down",   bg: "rgba(14,158,110,0.12)",  fg: C.mint },
  refund:   { icon: "refresh",      bg: "rgba(14,158,110,0.12)",  fg: C.mint },
  debit:    { icon: "arrow-up",     bg: "rgba(239,77,106,0.12)",  fg: C.rose },
  sent:     { icon: "arrow-up",     bg: "rgba(239,77,106,0.12)",  fg: C.rose },
  general:  { icon: "notifications", bg: C.ink3,                  fg: C.e1 },
};

function timeAgo(ts) {
  if (!ts) return "";
  const d = new Date(String(ts).replace(" ", "T"));
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 60) return "Just now";
  if (s < 3600) return Math.floor(s / 60) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  if (s < 604800) return Math.floor(s / 86400) + "d ago";
  return String(ts).slice(0, 10);
}

export default function NotificationsScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.notifications();
      setItems(r.notifications || []);
      // Opening the feed clears the unread badge.
      if ((r.unread || 0) > 0) api.markNotificationsRead().catch(() => {});
    } catch (_) {}
    finally { setLoading(false); setRefreshing(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <View style={styles.head}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
        <Text style={styles.title}>Notifications</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={C.e1} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.e1} />}>
          {items.length === 0 ? (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}><Ionicons name="notifications-outline" size={30} color={C.muted} /></View>
              <Text style={styles.emptyT}>You're all caught up</Text>
              <Text style={styles.emptyS}>Transaction alerts and updates will show here.</Text>
            </View>
          ) : (
            <View style={styles.card}>
              {items.map((n, i) => {
                const m = KIND_META[n.kind] || KIND_META.general;
                return (
                  <View key={n.id || i} style={[styles.row, i === items.length - 1 && { borderBottomWidth: 0 }]}>
                    <View style={[styles.rowIcon, { backgroundColor: m.bg }]}><Ionicons name={m.icon} size={17} color={m.fg} /></View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={styles.rowTop}>
                        <Text style={styles.rowTitle} numberOfLines={1}>{n.title}</Text>
                        {!n.read && <View style={styles.unreadDot} />}
                      </View>
                      <Text style={styles.rowBody}>{n.body}</Text>
                      <Text style={styles.rowTime}>{timeAgo(n.created_at)}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 54, paddingBottom: 12 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 18, fontWeight: "800" },
  card: { backgroundColor: C.ink2, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, ...SHADOW },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 13, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: C.line },
  rowIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 1 },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowTitle: { color: C.text, fontSize: 14.5, fontWeight: "700", flexShrink: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.e1 },
  rowBody: { color: C.muted, fontSize: 13, marginTop: 3, lineHeight: 18 },
  rowTime: { color: C.muted, fontSize: 11.5, marginTop: 6, opacity: 0.8 },
  empty: { alignItems: "center", paddingTop: 70, gap: 8 },
  emptyIcon: { width: 70, height: 70, borderRadius: 35, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  emptyT: { color: C.text, fontSize: 16, fontWeight: "800" },
  emptyS: { color: C.muted, fontSize: 13, textAlign: "center", maxWidth: 260 },
});

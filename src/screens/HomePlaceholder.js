import React, { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { C } from "../theme";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

// Slice 1 placeholder — proves the token works by loading /auth/me (real name + balance).
// Slice 2 replaces this with the full dashboard.
export default function HomePlaceholder() {
  const { user, logout, lock } = useAuth();
  const [me, setMe] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { const r = await api.me(); setMe(r.user || r); }
      catch (e) { setErr(e.message); }
      finally { setLoading(false); }
    })();
  }, []);

  const name = me?.full_name || me?.name || user?.full_name || user?.name || "there";
  const balance = me?.balance ?? me?.wallet?.available_balance;

  return (
    <View style={styles.wrap}>
      <Text style={styles.h}>You're in ✓</Text>
      <Text style={styles.sub}>Welcome, {name}</Text>
      {loading ? <ActivityIndicator color={C.e1} style={{ marginTop: 18 }} />
        : err ? <Text style={styles.err}>{err}</Text>
        : (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Available balance (live from your API)</Text>
            <Text style={styles.bal}>
              {balance != null ? "₦" + Number(balance).toLocaleString("en-NG", {minimumFractionDigits:2}) : "N/A"}
            </Text>
          </View>
        )}
      <Pressable style={styles.btn} onPress={lock}><Text style={styles.btnT}>Lock (test unlock)</Text></Pressable>
      <Pressable style={[styles.btn, styles.ghost]} onPress={logout}><Text style={[styles.btnT, {color:C.rose}]}>Log out</Text></Pressable>
      <Text style={styles.note}>Slice 1: auth + live API confirmed. Home & services come next.</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", padding: 26 },
  h: { color: C.text, fontSize: 26, fontWeight: "800" },
  sub: { color: C.muted, marginTop: 6, fontSize: 15 },
  card: { marginTop: 22, width: "100%", backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 20 },
  cardLabel: { color: C.muted, fontSize: 12 },
  bal: { color: C.text, fontSize: 30, fontWeight: "800", marginTop: 6 },
  err: { color: C.rose, marginTop: 18, textAlign: "center" },
  btn: { marginTop: 16, backgroundColor: C.ink3, paddingVertical: 14, paddingHorizontal: 26, borderRadius: 14, width: "100%", alignItems: "center" },
  ghost: { backgroundColor: "transparent", borderWidth: 1, borderColor: "rgba(255,107,139,0.3)" },
  btnT: { color: C.text, fontWeight: "600" },
  note: { color: C.muted, fontSize: 11, marginTop: 20, textAlign: "center" },
});

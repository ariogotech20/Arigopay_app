import React, { useCallback, useState } from "react";
import { View, Text, Pressable, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { api } from "../api/client";

// Recent sign ins (device, place, time) so customers can spot anything strange.
export default function LoginActivityScreen({ navigation }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { const r = await api.loginActivity(); setRows(r.activity || []); }
    catch (e) {}
    finally { setLoading(false); setRefreshing(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const when = (s) => {
    const d = new Date(String(s).replace(" ", "T"));
    return isNaN(d) ? s : d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
        <Text style={styles.title}>Recent sign ins</Text>
      </View>
      {loading ? <ActivityIndicator color={C.e1} style={{ marginTop: 40 }} /> : (
        <FlatList
          data={rows}
          keyExtractor={(x) => String(x.id)}
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.e1} />}
          ListEmptyComponent={<Text style={styles.empty}>Your sign ins will show here.</Text>}
          ListFooterComponent={rows.length ? <Text style={styles.note}>Don't recognise a sign in? Change your password now and contact support.</Text> : null}
          renderItem={({ item, index }) => (
            <View style={styles.row}>
              <View style={styles.icon}>
                <Ionicons name={item.channel === "app" ? "phone-portrait-outline" : "desktop-outline"} size={20} color={C.e1} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.dev}>{item.device}{index === 0 ? "  •  Latest" : ""}</Text>
                <Text style={styles.sub}>{item.location}{item.precise ? "" : " (approx.)"}</Text>
                <Text style={styles.sub}>{when(item.created_at)}  •  {item.channel === "app" ? "App" : "Website"}</Text>
              </View>
              {item.new_device && <Text style={styles.badge}>New</Text>}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.ink },
  head: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 56, paddingHorizontal: 20, paddingBottom: 8 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.line },
  title: { color: C.text, fontSize: 20, fontWeight: "800" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, marginBottom: 10 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(22,103,224,0.1)" },
  dev: { color: C.text, fontWeight: "700", fontSize: 14.5 },
  sub: { color: C.muted, fontSize: 12.5, marginTop: 2 },
  badge: { color: "#B45309", backgroundColor: "#FEF3C7", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, fontSize: 11, fontWeight: "700", overflow: "hidden" },
  empty: { color: C.muted, textAlign: "center", marginTop: 40 },
  note: { color: C.muted, fontSize: 12, marginTop: 8, lineHeight: 18 },
});

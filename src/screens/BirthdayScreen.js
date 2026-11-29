import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert, ActivityIndicator, Platform } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { C, GRAD } from "../theme";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

// Add date of birth once, so the app can wish the customer a happy birthday.
export default function BirthdayScreen({ navigation }) {
  const { refreshUser } = useAuth();
  const max = new Date(); max.setFullYear(max.getFullYear() - 18);
  const [date, setDate] = useState(new Date(1995, 0, 1));
  const [show, setShow] = useState(Platform.OS === "ios");
  const [busy, setBusy] = useState(false);

  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

  const save = () => {
    Alert.alert("Save birthday?", `${date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}\nYou can only set this once.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Save", onPress: async () => {
        setBusy(true);
        try {
          const r = await api.setBirthday(ymd(date));
          await refreshUser().catch(() => {});
          Alert.alert("Saved 🎉", r.message || "Birthday saved.", [{ text: "Done", onPress: () => navigation.goBack() }]);
        } catch (e) { Alert.alert("Couldn't save", e.message); }
        finally { setBusy(false); }
      } },
    ]);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
        <Text style={styles.title}>Your birthday</Text>
      </View>
      <Text style={{ fontSize: 50, textAlign: "center", marginTop: 10 }}>🎂</Text>
      <Text style={styles.sub}>Tell us your date of birth and we'll celebrate with you every year.</Text>

      {Platform.OS === "android" && (
        <Pressable onPress={() => setShow(true)} style={styles.dateBtn}>
          <Ionicons name="calendar-outline" size={18} color={C.e1} />
          <Text style={styles.dateT}>{date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</Text>
        </Pressable>
      )}
      {show && (
        <DateTimePicker value={date} mode="date" display={Platform.OS === "ios" ? "spinner" : "default"} maximumDate={max}
          onChange={(e, d) => { if (Platform.OS === "android") setShow(false); if (d) setDate(d); }} />
      )}

      <Pressable onPress={save} disabled={busy} style={{ marginTop: 24 }}>
        <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaT}>Save birthday</Text>}
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.ink, padding: 20, paddingTop: 56 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "700" },
  sub: { color: C.muted, fontSize: 14, textAlign: "center", marginTop: 10, marginBottom: 20, lineHeight: 20 },
  dateBtn: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 16 },
  dateT: { color: C.text, fontSize: 15, fontWeight: "600" },
  cta: { borderRadius: 15, paddingVertical: 16, alignItems: "center", minHeight: 54, justifyContent: "center" },
  ctaT: { color: "#fff", fontSize: 15.5, fontWeight: "700" },
});

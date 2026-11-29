import React, { useState, useCallback } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, Linking, Switch } from "react-native";
import Constants from "expo-constants";
import * as Clipboard from "expo-clipboard";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { C, SHADOW } from "../theme";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";
import { money } from "../utils/txn";
import config from "../../config";

export default function ProfileScreen({ navigation }) {
  const { user, logout, refreshUser } = useAuth();
  const [u, setU] = useState(user || {});
  const [bal, setBal] = useState(null);
  const [hidden, setHidden] = useState(true);
  const [creditAlerts, setCreditAlerts] = useState(true);

  useFocusEffect(useCallback(() => {
    refreshUser().then((fresh) => { if (fresh) setU(fresh); });
    api.balance().then((b) => setBal(b.balance)).catch(() => {});
    api.kycStatus().then((k) => setTier2(!!k.is_tier2)).catch(() => {});
    api.getAlerts().then((a) => setCreditAlerts(a.credit_alerts !== false)).catch(() => {});
  }, []));

  const name = u.full_name || [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || "Arigo User";
  const phone = u.phone || "N/A";
  const username = u.username ? "@" + u.username : "";
  const copyUsername = async () => {
    try { await Clipboard.setStringAsync(username); Alert.alert("Copied", "Your username is copied. Other Arigo Pay users can send you money with it."); } catch (_) {}
  };
  const [tier2, setTier2] = useState(false);
  const verified = tier2 || !!(u.is_verified || u.verified || u.is_tier2 || u.kyc_verified || (u.kyc && u.kyc.verified)
    || Number(u.tier) >= 2 || Number(u.tier_level) >= 2 || ["verified", "approved"].includes(String(u.kyc_status || "").toLowerCase()));

  const confirmLogout = () => Alert.alert("Log out", "Are you sure you want to log out?", [
    { text: "Cancel", style: "cancel" },
    { text: "Log out", style: "destructive", onPress: logout },
  ]);
  const toggleCreditAlerts = async (on) => {
    setCreditAlerts(on);
    try { await api.setCreditAlerts(on); } catch (e) { setCreditAlerts(!on); Alert.alert("Couldn't save", e.message); }
  };
  const openTerms = () => Linking.openURL(`${config.WEB_URL}/terms`).catch(() => {});
  const openPrivacy = () => Linking.openURL(`${config.WEB_URL}/privacy`).catch(() => {});

  const rows = [
    { icon: "person-outline", label: "Account Settings", on: () => navigation.navigate("Kyc") },
    { icon: "shield-checkmark-outline", label: "Change PIN", on: () => navigation.navigate("ChangePin") },
    { icon: "key-outline", label: "Forgot PIN", on: () => navigation.navigate("ForgotPin") },
    { icon: "location-outline", label: "Recent sign ins", on: () => navigation.navigate("LoginActivity") },
    { icon: "speedometer-outline", label: "Daily transfer limit", on: () => navigation.navigate("Limits") },
    { icon: "calendar-outline", label: "Scheduled payments", on: () => navigation.navigate("Scheduled") },
    { icon: "gift-outline", label: u.date_of_birth ? "Birthday: " + new Date(u.date_of_birth + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long" }) : "Add your birthday", on: () => u.date_of_birth ? Alert.alert("Birthday", "Your birthday is saved. Contact support if it's wrong.") : navigation.navigate("Birthday") },
    { icon: "help-buoy-outline", label: "Help & Support", on: () => navigation.navigate("Support") },
    { icon: "document-text-outline", label: "Terms & Conditions", on: openTerms },
    { icon: "lock-closed-outline", label: "Privacy Policy", on: openPrivacy },
    { icon: "person-remove-outline", label: "Close Account", on: () => navigation.navigate("CloseAccount") },
    { icon: "log-out-outline", label: "Log Out", on: confirmLogout, danger: true },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 56, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {navigation.canGoBack() && (
          <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={styles.back}>
            <Ionicons name="chevron-back" size={24} color={C.text} />
          </Pressable>
        )}

        {/* identity */}
        <View style={styles.idRow}>
          <View style={styles.avatar}><Ionicons name="person" size={34} color={C.e1} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{name}</Text>
            {!!username && (
              <Pressable onPress={copyUsername} style={styles.userTag} hitSlop={6}>
                <Text style={styles.userTagT}>{username}</Text>
                <Ionicons name="copy-outline" size={13} color={C.e1} />
              </Pressable>
            )}
            <Text style={styles.phone}>{phone}</Text>
            {verified ? (
              <View style={styles.verified}>
                <Ionicons name="checkmark-circle" size={15} color={C.mint} />
                <Text style={styles.verifiedT}>Account Verified</Text>
              </View>
            ) : (
              <Pressable style={styles.verified} onPress={() => navigation.navigate("Kyc")}>
                <Ionicons name="alert-circle" size={15} color="#E29400" />
                <Text style={[styles.verifiedT, { color: "#E29400" }]}>Verify your account</Text>
              </Pressable>
            )}
          </View>
          <Pressable hitSlop={8} onPress={() => navigation.navigate("EditProfile")}>
            <Ionicons name="create-outline" size={22} color={C.muted} />
          </Pressable>
        </View>

        {/* wallet balance */}
        <View style={styles.walletRow}>
          <View>
            <Text style={styles.wLabel}>Wallet Balance</Text>
            <View style={styles.wValueRow}>
              <Text style={styles.wValue}>{hidden ? "₦ • • • •" : money(bal)}</Text>
              <Pressable onPress={() => setHidden(!hidden)} hitSlop={8}>
                <Ionicons name={hidden ? "eye-off-outline" : "eye-outline"} size={18} color={C.muted} />
              </Pressable>
            </View>
          </View>
          <Pressable style={styles.addBtn} onPress={() => navigation.navigate("Fund")}>
            <Text style={styles.addT}>Add Money</Text>
          </Pressable>
        </View>

        {/* settings list */}
        <View style={styles.list}>
          {rows.map((r, i) => (
            <Pressable key={r.label} style={[styles.row, i === rows.length - 1 && { borderBottomWidth: 0 }]} onPress={r.on}>
              <View style={styles.rowIcon}><Ionicons name={r.icon} size={20} color={r.danger ? C.rose : C.e1} /></View>
              <Text style={[styles.rowLabel, r.danger && { color: C.rose }]}>{r.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={C.muted} />
            </Pressable>
          ))}
        </View>

        <View style={[styles.alertCard]}>
          <View style={styles.rowIcon}><Ionicons name="mail-outline" size={20} color={C.e1} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowLabel}>Email credit alerts</Text>
            <Text style={styles.alertSub}>Debit alerts are always on for your safety.</Text>
          </View>
          <Switch value={creditAlerts} onValueChange={toggleCreditAlerts} trackColor={{ true: C.e1 }} />
        </View>

        <Text style={styles.version}>Version {(Constants.expoConfig && Constants.expoConfig.version) || "1.0"}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  alertCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 14, marginTop: 14 },
  alertSub: { color: C.muted, fontSize: 12, marginTop: 2 },
  back: { width: 40, height: 40, borderRadius: 12, alignItems: "flex-start", justifyContent: "center", marginBottom: 6 },
  idRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 24 },
  avatar: { width: 66, height: 66, borderRadius: 33, backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  name: { color: C.text, fontSize: 19, fontWeight: "800", textTransform: "capitalize" },
  phone: { color: C.muted, fontSize: 13.5, marginTop: 2 },
  userTag: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", backgroundColor: "rgba(22,103,224,0.08)", borderRadius: 12, paddingVertical: 3, paddingHorizontal: 9, marginTop: 4 },
  userTagT: { color: C.e1, fontSize: 13, fontWeight: "700" },
  verified: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 6 },
  verifiedT: { color: C.mint, fontSize: 12.5, fontWeight: "600" },
  walletRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 18, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, marginBottom: 10 },
  wLabel: { color: C.muted, fontSize: 13 },
  wValueRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  wValue: { color: C.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  addBtn: { backgroundColor: C.e1, borderRadius: 24, paddingVertical: 12, paddingHorizontal: 20, ...SHADOW },
  addT: { color: "#fff", fontSize: 14, fontWeight: "700" },
  list: { marginTop: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 15, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.line },
  rowIcon: { width: 24, alignItems: "center" },
  rowLabel: { flex: 1, color: C.text, fontSize: 15, fontWeight: "600" },
  version: { color: C.muted, fontSize: 12, textAlign: "center", marginTop: 40 },
});

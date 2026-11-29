import React, { useState, useCallback, useEffect } from "react";
import * as SecureStore from "expo-secure-store";
import { View, Text, ScrollView, Pressable, StyleSheet, RefreshControl, Alert, ActivityIndicator, Modal } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { GRAD, C, SHADOW, SERVICE } from "../theme";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";
import { money, isInbound, sortNewest, cleanDesc } from "../utils/txn";
import CrystalLogo from "../components/CrystalLogo";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
function initials(name) {
  const p = String(name || "?").trim().split(/\s+/);
  return ((p[0]?.[0] || "") + (p[1]?.[0] || "")).toUpperCase() || "?";
}

export default function HomeScreen({ navigation }) {
  const { user, refreshUser } = useAuth();
  const [hidden, setHidden] = useState(true);   // balance hidden until tapped
  const [bal, setBal] = useState(null);
  const [wallet, setWallet] = useState("");
  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [unread, setUnread] = useState(0);
  const [bday, setBday] = useState(false);

  // Happy birthday popup, once on the day (29 Feb birthdays show on 28 Feb in other years)
  useEffect(() => {
    const dob = String(user?.date_of_birth || "");
    const m = dob.match(/^\d{4}-(\d{2})-(\d{2})/);
    if (!m) return;
    const now = new Date();
    const today = String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    const y = now.getFullYear();
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    let md = m[1] + "-" + m[2];
    if (md === "02-29" && !leap) md = "02-28";
    if (md !== today) return;
    const key = "arigo_bday_" + y;
    SecureStore.getItemAsync(key).then((seen) => { if (!seen) setBday(true); }).catch(() => setBday(true));
  }, [user?.date_of_birth]);
  const closeBday = () => { setBday(false); SecureStore.setItemAsync("arigo_bday_" + new Date().getFullYear(), "1").catch(() => {}); };

  const load = useCallback(async () => {
    setErr("");
    try {
      refreshUser().catch(() => {});
      const [b, t] = await Promise.all([api.balance(), api.transactions()]);
      setBal(b.balance); setWallet(b.wallet_number || "");
      setTxns(sortNewest(t.transactions || []).slice(0, 5));
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); setRefreshing(false); }
    // Unread badge for the bell — non-blocking.
    api.notifications().then((r) => setUnread(r.unread || 0)).catch(() => {});
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const first = (user?.full_name || user?.name || "there").split(" ")[0];
  const tag = user?.username ? "@" + user.username : "";
  const tier2 = !!(user?.is_verified || user?.verified || user?.is_tier2 || user?.kyc_verified || Number(user?.tier || user?.tier_level) >= 2 || String(user?.kyc_status || "").toLowerCase() === "verified");
  const kycPending = String(user?.kyc_status || "").toLowerCase() === "pending";
  const copyWallet = async () => {
    if (!tag) return;
    try { await Clipboard.setStringAsync(tag); Alert.alert("Copied", "Your username is copied. Other Arigo Pay users can send you money with it."); } catch (_) {}
  };

  // Quick Services — high-frequency actions, pastel tiles like the prototype.
  const quick = [
    { icon: "paper-plane", label: "Transfer", c: SERVICE.blue, on: () => navigation.navigate("Transfer") },
    { icon: "phone-portrait", label: "Airtime", c: SERVICE.sky, on: () => navigation.navigate("Airtime") },
    { icon: "wifi", label: "Data", c: SERVICE.purple, on: () => navigation.navigate("Data") },
    { icon: "receipt", label: "Bills", c: SERVICE.amber, on: () => navigation.navigate("Bills") },
  ];

  // Your Money — secondary actions as a list.
  const yourMoney = [
    { icon: "arrow-up-circle", label: "Send Money", sub: "To any bank or Arigo user", on: () => navigation.navigate("Send") },
    { icon: "arrow-down-circle", label: "Receive Money", sub: "Your account number & username", on: () => navigation.navigate("Fund") },
    { icon: "business", label: "Bank Transfer", sub: "Send to any Nigerian bank", on: () => navigation.navigate("BankTransfer") },
    { icon: "time", label: "Transaction History", sub: "All your activity", on: () => navigation.navigate("History") },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 54, paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.e1} />}>

        {/* header */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <CrystalLogo size={30} logoScale={0.64} />
            <Text style={styles.wordmark}>ArigoPay</Text>
          </View>
          <View style={styles.headIcons}>
            <Pressable onPress={() => navigation.navigate("Notifications")} style={styles.iconBtn}>
              <Ionicons name="notifications-outline" size={19} color={C.text} />
              {unread > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeT}>{unread > 9 ? "9+" : unread}</Text>
                </View>
              )}
            </Pressable>
            <Pressable onPress={() => navigation.navigate("Profile")} style={styles.avatarBtn}>
              <Ionicons name="person" size={18} color={C.e1} />
            </Pressable>
          </View>
        </View>
        <View style={styles.greetBlock}>
          <Text style={styles.greet}>{greeting()},</Text>
          <Text style={styles.name}>{first} 👋</Text>
        </View>

        {/* balance card */}
        <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.balCard}>
          <View style={styles.balTop}>
            <Text style={styles.balLabel}>TOTAL BALANCE</Text>
            <Pressable onPress={() => setHidden(!hidden)} hitSlop={8}>
              <Ionicons name={hidden ? "eye-off" : "eye"} size={17} color="rgba(255,255,255,0.95)" />
            </Pressable>
          </View>
          {loading ? <ActivityIndicator color="#fff" style={{ alignSelf: "flex-start", marginTop: 10 }} />
            : <Text style={styles.balValue}>{hidden ? "₦ • • • • • •" : money(bal)}</Text>}

          <Pressable onPress={copyWallet} style={styles.walletRow} hitSlop={6}>
            <Ionicons name="at-outline" size={14} color="rgba(255,255,255,0.85)" />
            <Text style={styles.walletNo}>{tag || "N/A"}</Text>
            {!!tag && <Ionicons name="copy-outline" size={13} color="rgba(255,255,255,0.8)" />}
          </Pressable>

          <View style={styles.balBtns}>
            <Pressable style={styles.balBtnSolid} onPress={() => navigation.navigate("Fund")}>
              <Ionicons name="add" size={17} color={C.e1} />
              <Text style={styles.balBtnSolidT}>Add Money</Text>
            </Pressable>
            <Pressable style={styles.balBtnGhost} onPress={() => navigation.navigate("Transfer")}>
              <Ionicons name="arrow-up" size={16} color="#fff" />
              <Text style={styles.balBtnGhostT}>Withdraw</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {/* Tier 2 upgrade */}
        {!tier2 && (
          <Pressable onPress={() => navigation.navigate("Kyc")} style={styles.tierCard}>
            <View style={styles.tierIcon}><Ionicons name={kycPending ? "hourglass-outline" : "lock-open-outline"} size={20} color={C.e1} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tierH}>{kycPending ? "Verification in review" : "Unlock Tier 2 to enjoy more"}</Text>
              <Text style={styles.tierS}>{kycPending ? "We'll notify you as soon as Tier 2 is unlocked." : "Bank transfers, your own account number, NGN & USD cards and higher limits."}</Text>
            </View>
            {!kycPending && <Ionicons name="chevron-forward" size={18} color={C.e1} />}
          </Pressable>
        )}

        {/* quick services */}
        <View style={styles.quickRow}>
          {quick.map((q) => (
            <Pressable key={q.label} style={styles.quickItem} onPress={q.on}>
              <View style={[styles.quickIcon, { backgroundColor: q.c.bg }]}><Ionicons name={q.icon} size={22} color={q.c.fg} /></View>
              <Text style={styles.quickLabel}>{q.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* your money */}
        <Text style={styles.section}>Your Money</Text>
        <View style={styles.listCard}>
          {yourMoney.map((m, i) => (
            <Pressable key={m.label} style={[styles.listRow, i === yourMoney.length - 1 && { borderBottomWidth: 0 }]} onPress={m.on}>
              <View style={styles.listIcon}><Ionicons name={m.icon} size={19} color={C.e1} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listTitle}>{m.label}</Text>
                <Text style={styles.listSub}>{m.sub}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={C.muted} />
            </Pressable>
          ))}
        </View>

        {/* promo */}
        <Pressable onPress={() => navigation.navigate("Rewards")}>
          <LinearGradient colors={["#0B50D8", "#0A3E9E"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.promo}>
            <View style={{ flex: 1 }}>
              <Text style={styles.promoH}><Text style={{ color: "#8FC2FF" }}>Earn</Text> while you transact</Text>
              <Text style={styles.promoS}>Get cashback on selected bills and airtime.</Text>
              <Text style={styles.promoLink}>Learn more →</Text>
            </View>
            <Ionicons name="gift" size={40} color="#F5C542" />
          </LinearGradient>
        </Pressable>

        {/* recent */}
        <View style={styles.sectionRow}>
          <Text style={styles.section}>Recent activity</Text>
          {txns.length > 0 && (
            <Pressable onPress={() => navigation.navigate("History")} hitSlop={8}><Text style={styles.seeAll}>See all</Text></Pressable>
          )}
        </View>
        {loading ? <ActivityIndicator color={C.e1} style={{ marginTop: 16 }} />
          : err ? <Text style={styles.err}>{err}</Text>
          : txns.length === 0 ? (
            <View style={[styles.listCard, styles.empty]}>
              <Ionicons name="receipt-outline" size={30} color={C.muted} />
              <Text style={styles.emptyT}>No transactions yet.</Text>
              <Text style={styles.emptyS}>Fund your wallet to get started.</Text>
            </View>
          ) : (
            <View style={styles.listCard}>
              {txns.map((t, i) => {
                const inbound = isInbound(t);
                return (
                  <Pressable key={t.reference || i} style={[styles.txnRow, i === txns.length - 1 && { borderBottomWidth: 0 }]}
                    onPress={() => navigation.navigate("TxnDetail", { reference: t.reference, txn: t })}>
                    <View style={[styles.txnIcon, { backgroundColor: inbound ? "rgba(18,161,80,0.10)" : "rgba(239,77,106,0.10)" }]}>
                      <Ionicons name={inbound ? "arrow-down" : "arrow-up"} size={16} color={inbound ? C.mint : C.rose} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.txnTitle} numberOfLines={1}>{cleanDesc(t.description || (t.type ? String(t.type).replace(/_/g, " ") : "Transaction"))}</Text>
                      <Text style={styles.txnMeta}>{t.status} • {t.created_at ? String(t.created_at).slice(0, 16).replace("T", " ") : ""}</Text>
                    </View>
                    <Text style={[styles.txnAmt, { color: inbound ? C.mint : C.text }]}>{inbound ? "+" : "−"}{money(t.amount)}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        {!user?.date_of_birth && (
          <Pressable onPress={() => navigation.navigate("Birthday")} style={styles.bdHint}>
            <Text style={{ fontSize: 22 }}>🎂</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.tierH}>When is your birthday?</Text>
              <Text style={styles.tierS}>Add it so we can celebrate with you.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={C.e1} />
          </Pressable>
        )}
      </ScrollView>

      <Modal visible={bday} transparent animationType="fade" onRequestClose={closeBday}>
        <View style={styles.bdBack}>
          <View style={styles.bdCard}>
            <Text style={{ fontSize: 58 }}>🎂</Text>
            <Text style={styles.bdH}>Happy Birthday, {(user?.first_name || String(user?.full_name || "").split(" ")[0] || "friend")}!</Text>
            <Text style={styles.bdP}>Everyone at Arigo Pay wishes you a wonderful day and a year full of good things. Thank you for being part of our family. 🎉</Text>
            <Pressable onPress={closeBday} style={{ alignSelf: "stretch" }}>
              <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.bdBtn}>
                <Text style={styles.bdBtnT}>Thank you!</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  bdHint: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(245,158,11,0.08)", borderWidth: 1, borderColor: "rgba(245,158,11,0.25)", borderRadius: 16, padding: 14, marginTop: 18 },
  bdBack: { flex: 1, backgroundColor: "rgba(15,23,42,0.6)", alignItems: "center", justifyContent: "center", padding: 24 },
  bdCard: { backgroundColor: "#fff", borderRadius: 24, padding: 28, alignItems: "center", width: "100%", maxWidth: 380 },
  bdH: { color: C.text, fontSize: 22, fontWeight: "800", textAlign: "center", marginTop: 12 },
  bdP: { color: C.muted, fontSize: 14, textAlign: "center", lineHeight: 20, marginTop: 10, marginBottom: 22 },
  bdBtn: { borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  bdBtnT: { color: "#fff", fontWeight: "700", fontSize: 15.5 },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  wordmark: { color: C.text, fontSize: 19, fontWeight: "800", letterSpacing: -0.3 },
  greetBlock: { marginTop: 14, marginBottom: 16 },
  greet: { color: C.muted, fontSize: 13 },
  name: { color: C.text, fontSize: 22, fontWeight: "800", marginTop: 2, textTransform: "capitalize" },
  headIcons: { flexDirection: "row", gap: 10, alignItems: "center" },
  iconBtn: { width: 42, height: 42, borderRadius: 13, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", ...SHADOW },
  badge: { position: "absolute", top: 6, right: 6, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: C.rose, alignItems: "center", justifyContent: "center", paddingHorizontal: 4, borderWidth: 1.5, borderColor: C.ink2 },
  badgeT: { color: "#fff", fontSize: 9.5, fontWeight: "800" },
  avatarBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },

  balCard: { borderRadius: 24, padding: 22, overflow: "hidden" },
  balTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  balLabel: { color: "rgba(255,255,255,0.85)", fontSize: 11.5, fontWeight: "700", letterSpacing: 1 },
  balValue: { color: "#fff", fontSize: 34, fontWeight: "800", marginTop: 8, letterSpacing: -0.5 },
  walletRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 12 },
  tierCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(22,103,224,0.07)", borderWidth: 1, borderColor: "rgba(22,103,224,0.18)", borderRadius: 16, padding: 14, marginTop: 16 },
  tierIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  tierH: { color: C.text, fontSize: 14.5, fontWeight: "800" },
  tierS: { color: C.muted, fontSize: 12, marginTop: 2, lineHeight: 17 },
  walletNo: { color: "rgba(255,255,255,0.88)", fontSize: 12.5, letterSpacing: 0.8, fontWeight: "600" },
  balBtns: { flexDirection: "row", gap: 12, marginTop: 20 },
  balBtnSolid: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#fff", borderRadius: 13, paddingVertical: 12 },
  balBtnSolidT: { color: C.e1, fontSize: 14, fontWeight: "700" },
  balBtnGhost: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", borderRadius: 13, paddingVertical: 12 },
  balBtnGhostT: { color: "#fff", fontSize: 14, fontWeight: "700" },

  quickRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 22 },
  quickItem: { alignItems: "center", gap: 9, width: "23%" },
  quickIcon: { width: 58, height: 58, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  quickLabel: { color: C.text, fontSize: 12, fontWeight: "600", textAlign: "center" },

  section: { color: C.text, fontSize: 16, fontWeight: "800", marginTop: 26, marginBottom: 12, letterSpacing: -0.2 },
  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 26 },
  seeAll: { color: C.e1, fontSize: 13, fontWeight: "700" },

  listCard: { backgroundColor: C.ink2, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, ...SHADOW },
  listRow: { flexDirection: "row", alignItems: "center", gap: 13, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: C.line },
  listIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" },
  listTitle: { color: C.text, fontSize: 14.5, fontWeight: "700" },
  listSub: { color: C.muted, fontSize: 12, marginTop: 2 },

  promo: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 20, padding: 20, marginTop: 22, overflow: "hidden" },
  promoH: { color: "#fff", fontSize: 17, fontWeight: "800" },
  promoS: { color: "rgba(255,255,255,0.85)", fontSize: 12.5, marginTop: 5, lineHeight: 17 },
  promoLink: { color: "#fff", fontSize: 13, fontWeight: "700", marginTop: 10 },

  txnRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.line },
  txnIcon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  txnTitle: { color: C.text, fontSize: 14, fontWeight: "600", textTransform: "capitalize" },
  txnMeta: { color: C.muted, fontSize: 11.5, marginTop: 2, textTransform: "capitalize" },
  txnAmt: { fontSize: 14, fontWeight: "700" },
  err: { color: C.rose, marginTop: 16 },
  empty: { alignItems: "center", paddingVertical: 30, gap: 6 },
  emptyT: { color: C.text, fontSize: 14, fontWeight: "700" },
  emptyS: { color: C.muted, fontSize: 12 },
});

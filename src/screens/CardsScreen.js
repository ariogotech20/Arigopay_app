import React, { useState, useCallback } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, ActivityIndicator, RefreshControl, Modal } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C } from "../theme";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { cardBrand } from "../utils/txn";
import PinSheet from "../components/PinSheet";
import AddressFields, { addressComplete } from "../components/AddressFields";
import NinPhotoPicker, { appendPhoto } from "../components/NinPhotoPicker";
import { fmtDob, isoDob } from "../utils/dob";

const usd = (n) => "$" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ngn = (n) => "₦" + Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function CardsScreen({ navigation }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tier2, setTier2] = useState(false);
  const [cards, setCards] = useState([]);
  const [rate, setRate] = useState(1550);

  const [createOpen, setCreateOpen] = useState(false);
  const [initUsd, setInitUsd] = useState("5");
  const [minUsd, setMinUsd] = useState(5);
  const [fee, setFee] = useState(1500);
  const [cardPin, setCardPin] = useState("");
  const [needsAddr, setNeedsAddr] = useState(false);
  const [needsPhoto, setNeedsPhoto] = useState(false);
  const [addr, setAddr] = useState({ house_no: "", street: "", state: "", city: "" });
  const [photo, setPhoto] = useState(null);
  const [needsDob, setNeedsDob] = useState(false);
  const [dob, setDob] = useState(""); // DD/MM/YYYY
  const [gender, setGender] = useState("");
  const [fundOpen, setFundOpen] = useState(false);
  const [fundAmt, setFundAmt] = useState("");
  const [activeCard, setActiveCard] = useState(null);

  const [pinOpen, setPinOpen] = useState(false);
  const [pending, setPending] = useState(null); // { kind: 'create'|'fund'|'details', ... }
  const [busy, setBusy] = useState(false);
  const [reveal, setReveal] = useState(null); // details result

  const [naira, setNaira] = useState(null);
  const load = useCallback(async () => {
    try {
      const r = await api.cards();
      setTier2(!!r.is_tier2);
      setCards(r.cards || []);
      if (r.exchange_rate) setRate(Number(r.exchange_rate));
      if (r.card_min_usd) { setMinUsd(Number(r.card_min_usd)); }
      if (r.card_fee_ngn !== undefined) setFee(Number(r.card_fee_ngn));
      setNeedsAddr(!!r.needs_card_address);
      setNeedsPhoto(!!r.needs_id_photo);
      setNeedsDob(!!r.needs_dob);
      if (r.dob && /^\d{4}-\d{2}-\d{2}$/.test(r.dob)) { const [y, m, d] = r.dob.split("-"); setDob((x) => x || `${d}/${m}/${y}`); }
      if (r.gender) setGender((g) => g || String(r.gender).toLowerCase());
      if (r.card_address) setAddr((a) => ({
        house_no: a.house_no || r.card_address.house_no || "",
        street: a.street || r.card_address.street || "",
        state: a.state || r.card_address.state || "",
        city: a.city || r.card_address.city || "",
      }));
    } catch (e) {}
    finally { setLoading(false); setRefreshing(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); api.nairaCard().then(setNaira).catch(() => setNaira(null)); }, [load]));

  const startCreate = () => {
    const amt = Number(initUsd);
    if (!amt || amt < minUsd) return Alert.alert(`Minimum ${usd(minUsd)}`, `First funding must be at least ${usd(minUsd)}.`);
    if (!/^\d{4}$/.test(cardPin)) return Alert.alert("Card PIN", "Choose a 4 digit PIN for the card.");
    if (needsAddr && !addressComplete(addr)) return Alert.alert("Address needed", "Enter your house number, street, state and city.");
    if (needsPhoto && !photo) return Alert.alert("NIN photo needed", "Add a clear photo of your NIN slip or NIN card.");
    if (needsDob && (!isoDob(dob) || !gender)) return Alert.alert("Date of birth and gender", "Enter your date of birth (DD/MM/YYYY) and gender as they are on your BVN.");
    setCreateOpen(false);
    setPending({ kind: "create" });
    setPinOpen(true);
  };
  const startFund = () => {
    if (!fundAmt || Number(fundAmt) < rate) return Alert.alert("Check amount", `Minimum funding is about ${ngn(rate)} ($1).`);
    setFundOpen(false);
    setPending({ kind: "fund", card: activeCard });
    setPinOpen(true);
  };
  const startReveal = (card) => { setPending({ kind: "details", card }); setPinOpen(true); };

  const onPin = async (pin) => {
    setBusy(true);
    try {
      if (pending.kind === "create") {
        const fd = new FormData();
        fd.append("amount", String(Number(initUsd)));
        fd.append("pin", pin);
        fd.append("card_pin", cardPin);
        if (needsAddr || addressComplete(addr)) {
          fd.append("house_no", addr.house_no.trim());
          fd.append("street", addr.street.trim());
          fd.append("state", addr.state);
          fd.append("city", addr.city.trim());
        }
        appendPhoto(fd, "id_photo", photo);
        if (isoDob(dob)) fd.append("date_of_birth", isoDob(dob));
        if (gender) fd.append("gender", gender);
        const r = await api.createCard(fd);
        setPinOpen(false);
        Alert.alert(r.pending ? "Card on the way" : "Card created", r.message || "Your virtual dollar card is ready.");
        setInitUsd(String(minUsd)); setCardPin(""); setPhoto(null); load();
      } else if (pending.kind === "fund") {
        const r = await api.fundCard({ card_id: pending.card.id, amount: Number(fundAmt), pin });
        setPinOpen(false);
        Alert.alert(r.pending ? "Top up processing" : "Card funded", r.message || "Your card has been funded.");
        setFundAmt(""); load();
      } else if (pending.kind === "details") {
        const r = await api.cardDetails({ card_id: pending.card.id, pin });
        setPinOpen(false);
        setReveal(r.card || r);
      }
    } catch (e) {
      setPinOpen(false);
      const msg = e.message || "Please try again.";
      const d = e.data || {};
      if (pending.kind === "create" && (d.needs_address || d.needs_id || d.needs_dob)) {
        if (d.needs_address) setNeedsAddr(true);
        if (d.needs_id) setNeedsPhoto(true);
        if (d.needs_dob) setNeedsDob(true);
        Alert.alert("A little more needed", msg, [{ text: "OK", onPress: () => setCreateOpen(true) }]);
      } else if (d.requires_tier2 || /tier\s*2/i.test(msg)) {
        Alert.alert("Verification required", "Cards need Tier 2 KYC. Complete it now?", [
          { text: "Later", style: "cancel" }, { text: "Verify", onPress: () => navigation.navigate("Kyc") },
        ]);
      } else Alert.alert("Couldn't complete", msg);
    } finally { setBusy(false); }
  };

  const toggleFreeze = async (card) => {
    try { const r = await api.toggleCard(card.id); Alert.alert("Done", r.message || "Card updated."); load(); }
    catch (e) { Alert.alert("Couldn't update", e.message); }
  };
  const terminate = (card) => Alert.alert("Close card", "This permanently closes the card. Any balance left will be returned to your wallet. Continue?", [
    { text: "Cancel", style: "cancel" },
    { text: "Close card", style: "destructive", onPress: async () => {
      try { const r = await api.terminateCard(card.id); Alert.alert(r.pending ? "Closing card" : "Card closed", r.message || "Card closed."); load(); }
      catch (e) { Alert.alert("Couldn't close card", e.message); }
    } },
  ]);

  // A card stuck on "being created" for 15 minutes or more can be cancelled for a full refund.
  const cancelStuck = (card) => Alert.alert("Cancel card request", "Cancel this card and return the card fee and funding to your wallet?", [
    { text: "Keep waiting", style: "cancel" },
    { text: "Cancel card", style: "destructive", onPress: async () => {
      try { const r = await api.terminateCard(card.id); Alert.alert("Done", r.message || "Card request cancelled."); load(); }
      catch (e) { Alert.alert("Please wait", e.message); }
    } },
  ]);

  const pinTitle = pending?.kind === "create" ? "Confirm new card" : pending?.kind === "fund" ? "Confirm funding" : "Reveal card details";

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.e1} />}>
        <View style={styles.head}>
          {navigation.canGoBack() && (
            <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          )}
          <Text style={styles.title}>Cards & Wallet</Text>
        </View>

        {loading ? <ActivityIndicator color={C.e1} style={{ marginTop: 40 }} />
          : !tier2 ? (
            <View style={styles.lock}>
              <Ionicons name="lock-closed" size={40} color={C.muted} />
              <Text style={styles.lockT}>Verify to unlock cards</Text>
              <Text style={styles.lockS}>Virtual dollar cards require Tier 2 (BVN, NIN & address).</Text>
              <Pressable onPress={() => navigation.navigate("Kyc")} style={{ marginTop: 8 }}>
                <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}><Text style={styles.ctaT}>Complete verification</Text></LinearGradient>
              </Pressable>
            </View>
          ) : (
            <>
              {cards.filter((c) => c.status !== "terminated").map((card) => {
                const frozen = card.status === "frozen";
                const dead = card.status === "terminated";
                const making = card.status === "pending";
                return (
                  <View key={card.id} style={{ marginBottom: 18, opacity: dead ? 0.5 : 1 }}>
                    <LinearGradient colors={frozen ? ["#33415A", "#1B2438"] : GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                        <Text style={styles.cardBrand}>{cardBrand(card.brand)}</Text>
                        <Text style={styles.cardStatus}>{making ? "BEING CREATED" : String(card.status || "").toUpperCase()}</Text>
                      </View>
                      <Text style={styles.cardBal}>{usd(card.balance)} <Text style={styles.cardCur}>{card.currency || "USD"}</Text></Text>
                      <Text style={styles.cardPan}>{(card.card_number || card.masked_pan) ? "•••• •••• •••• " + String(card.card_number || card.masked_pan).slice(-4) : "•••• •••• •••• ••••"}</Text>
                      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10 }}>
                        <Text style={styles.cardHolder}>{card.card_name || card.card_holder_name || "N/A"}</Text>
                        <Text style={styles.cardExp}>{card.expiry_month && card.expiry_month !== "00" ? `${card.expiry_month}/${String(card.expiry_year).slice(-2)}` : ""}</Text>
                      </View>
                    </LinearGradient>
                    {making && (
                      <>
                        <Text style={styles.hint}>Your card is being created. Pull down to refresh in a few minutes.</Text>
                        <Pressable onPress={() => cancelStuck(card)} style={{ alignSelf: "flex-start", marginTop: 10, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: "#f87171" }}>
                          <Text style={{ color: "#f87171", fontWeight: "700", fontSize: 13 }}>Taking too long? Cancel and get refund</Text>
                        </Pressable>
                      </>
                    )}
                    {!dead && !making && (
                      <View style={styles.actions}>
                        <CardAction icon="add-circle-outline" label="Fund" onPress={() => { setActiveCard(card); setFundOpen(true); }} />
                        <CardAction icon="eye-outline" label="Details" onPress={() => startReveal(card)} />
                        <CardAction icon={frozen ? "play-outline" : "snow-outline"} label={frozen ? "Unfreeze" : "Freeze"} onPress={() => toggleFreeze(card)} />
                        <CardAction icon="trash-outline" label="Close" danger onPress={() => terminate(card)} />
                      </View>
                    )}
                  </View>
                );
              })}

              {!cards.some((c) => c.status !== "terminated") && <Pressable onPress={() => setCreateOpen(true)} style={styles.addCard}>
                <Ionicons name="add" size={20} color={C.e1} />
                <Text style={styles.addT}>Create a dollar card</Text>
              </Pressable>}
            </>
          )}

          {/* Naira cards (Verve): virtual and physical, managed on their own screen */}
          {naira?.enabled && (
            <Pressable onPress={() => navigation.navigate("NairaCard")} style={styles.nairaBox}>
              <View style={styles.nairaIcon}><Ionicons name="card" size={22} color="#0f766e" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.nairaT}>Naira Card (Verve)</Text>
                <Text style={styles.nairaS}>{nairaSummary(naira)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={C.muted} />
            </Pressable>
          )}
      </ScrollView>

      {/* create modal */}
      <Modal visible={createOpen} transparent animationType="slide" onRequestClose={() => setCreateOpen(false)}>
        <View style={styles.mWrap}><View style={styles.mCard}>
          <ScrollView style={{ maxHeight: 560 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={styles.mTitle}>New dollar card</Text>
          <Text style={styles.label}>First funding (USD, min {usd(minUsd)})</Text>
          <TextInput style={styles.input} value={initUsd} onChangeText={setInitUsd} keyboardType="number-pad" placeholder={String(minUsd)} placeholderTextColor={C.muted} />
          <Text style={styles.hint}>≈ {ngn(Number(initUsd || 0) * rate + fee)} from your wallet (includes {ngn(fee)} card fee)</Text>

          <Text style={styles.label}>Choose a card PIN (4 digits)</Text>
          <TextInput style={styles.input} value={cardPin} onChangeText={(x) => setCardPin(x.replace(/\D/g, "").slice(0, 4))} keyboardType="number-pad" secureTextEntry placeholder="••••" placeholderTextColor={C.muted} maxLength={4} />
          <Text style={styles.hint}>Use a different PIN from your Arigo Pay PIN.</Text>

          {needsAddr && (
            <>
              <Text style={[styles.label, { color: C.text, fontWeight: "700" }]}>Your home address (first card only)</Text>
              <AddressFields value={addr} onChange={setAddr} inputStyle={{ backgroundColor: C.ink3 }} />
            </>
          )}
          {needsPhoto && <NinPhotoPicker photo={photo} onChange={setPhoto} />}
          {needsDob && (
            <>
              <Text style={[styles.label, { color: C.text, fontWeight: "700" }]}>As shown on your BVN</Text>
              <Text style={styles.label}>Date of birth (DD/MM/YYYY)</Text>
              <TextInput style={styles.input} value={dob} onChangeText={(x) => setDob(fmtDob(x))} keyboardType="number-pad" placeholder="DD/MM/YYYY" placeholderTextColor={C.muted} maxLength={10} />
              <Text style={styles.label}>Gender</Text>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {["male", "female"].map((g) => (
                  <Pressable key={g} onPress={() => setGender(g)} style={[styles.input, { flex: 1, alignItems: "center", borderWidth: 1, borderColor: gender === g ? C.e1 : "transparent" }]}>
                    <Text style={{ color: gender === g ? C.e1 : C.text, fontWeight: "700" }}>{g === "male" ? "Male" : "Female"}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}

          <View style={styles.mBtns}>
            <Pressable style={styles.mCancel} onPress={() => setCreateOpen(false)}><Text style={styles.mCancelT}>Cancel</Text></Pressable>
            <Pressable style={styles.mOk} onPress={startCreate}><Text style={styles.mOkT}>Continue</Text></Pressable>
          </View>
          </ScrollView>
        </View></View>
      </Modal>

      {/* fund modal */}
      <Modal visible={fundOpen} transparent animationType="slide" onRequestClose={() => setFundOpen(false)}>
        <View style={styles.mWrap}><View style={styles.mCard}>
          <Text style={styles.mTitle}>Fund card</Text>
          <Text style={styles.label}>Amount (₦)</Text>
          <TextInput style={styles.input} value={fundAmt} onChangeText={setFundAmt} keyboardType="number-pad" placeholder="₦ amount" placeholderTextColor={C.muted} />
          <Text style={styles.hint}>≈ {usd(Number(fundAmt || 0) / rate)} to your card</Text>
          <View style={styles.mBtns}>
            <Pressable style={styles.mCancel} onPress={() => setFundOpen(false)}><Text style={styles.mCancelT}>Cancel</Text></Pressable>
            <Pressable style={styles.mOk} onPress={startFund}><Text style={styles.mOkT}>Continue</Text></Pressable>
          </View>
        </View></View>
      </Modal>

      {/* reveal details modal */}
      <Modal visible={!!reveal} transparent animationType="fade" onRequestClose={() => setReveal(null)}>
        <View style={styles.mWrap}><View style={styles.mCard}>
          <Text style={styles.mTitle}>Card details</Text>
          <Detail k="Card number" v={reveal?.pan || reveal?.card_number || reveal?.masked_pan} />
          <Detail k="Expiry" v={reveal?.expiry || `${reveal?.expiry_month || ""}/${reveal?.expiry_year || ""}`} />
          <Detail k="CVV" v={reveal?.cvv} />
          <Detail k="Holder" v={reveal?.card_name || reveal?.card_holder_name} />
          {!!reveal?.billing_address?.street && (
            <Detail k="Billing address" v={[reveal.billing_address.street, reveal.billing_address.city, reveal.billing_address.state, reveal.billing_address.zip, reveal.billing_address.country].filter(Boolean).join(", ")} />
          )}
          <Text style={styles.hint}>Keep these details private. Anyone with them can spend from your card.</Text>
          <Pressable style={[styles.mOk, { marginTop: 14 }]} onPress={() => setReveal(null)}><Text style={styles.mOkT}>Done</Text></Pressable>
        </View></View>
      </Modal>

      <PinSheet visible={pinOpen} busy={busy} onClose={() => setPinOpen(false)} onSubmit={onPin} title={pinTitle} subtitle="Enter your transaction PIN" />
    </View>
  );
}

function CardAction({ icon, label, onPress, danger }) {
  return (
    <Pressable style={styles.act} onPress={onPress}>
      <View style={[styles.actIcon, danger && { borderColor: "rgba(255,107,139,0.4)" }]}>
        <Ionicons name={icon} size={18} color={danger ? C.rose : C.e1} />
      </View>
      <Text style={[styles.actL, danger && { color: C.rose }]}>{label}</Text>
    </Pressable>
  );
}
function Detail({ k, v }) {
  return (
    <View style={styles.dRow}><Text style={styles.dK}>{k}</Text><Text style={styles.dV} selectable>{v || "N/A"}</Text></View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 18 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "700" },
  lock: { alignItems: "center", gap: 8, paddingVertical: 40 },
  lockT: { color: C.text, fontSize: 17, fontWeight: "700" },
  lockS: { color: C.muted, fontSize: 13, textAlign: "center", maxWidth: "85%", lineHeight: 19 },
  card: { borderRadius: 20, padding: 20, minHeight: 172, justifyContent: "space-between" },
  cardBrand: { color: "#fff", fontSize: 16, fontWeight: "800", letterSpacing: 1 },
  cardStatus: { color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "700" },
  cardBal: { color: "#fff", fontSize: 26, fontWeight: "800", marginTop: 14 },
  cardCur: { fontSize: 13, fontWeight: "600" },
  cardPan: { color: "rgba(255,255,255,0.92)", fontSize: 16, letterSpacing: 2, marginTop: 12 },
  cardHolder: { color: "rgba(255,255,255,0.9)", fontSize: 12, textTransform: "uppercase" },
  cardExp: { color: "rgba(255,255,255,0.9)", fontSize: 12 },
  actions: { flexDirection: "row", justifyContent: "space-between", marginTop: 12 },
  act: { alignItems: "center", gap: 6, width: "23%" },
  actIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  actL: { color: C.muted, fontSize: 11.5 },
  nairaBox: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 22, padding: 16, borderRadius: 16, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line },
  nairaIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(15,118,110,0.12)", alignItems: "center", justifyContent: "center" },
  nairaT: { color: C.text, fontSize: 15, fontWeight: "700" },
  nairaS: { color: C.muted, fontSize: 12.5, marginTop: 3 },
  addCard: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, borderRadius: 14, borderWidth: 1, borderColor: C.e1, borderStyle: "dashed", backgroundColor: "rgba(22,103,224,0.06)" },
  addT: { color: C.e1, fontSize: 14, fontWeight: "700" },
  cta: { borderRadius: 15, paddingVertical: 15, paddingHorizontal: 24, alignItems: "center" },
  ctaT: { color: "#fff", fontSize: 15, fontWeight: "700" },
  mWrap: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 24 },
  mCard: { backgroundColor: C.ink2, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 20 },
  mTitle: { color: C.text, fontSize: 18, fontWeight: "800", marginBottom: 4 },
  label: { color: C.muted, fontSize: 12.5, marginTop: 14, marginBottom: 8 },
  input: { backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, color: C.text, fontSize: 16 },
  hint: { color: C.muted, fontSize: 12, marginTop: 8 },
  mBtns: { flexDirection: "row", gap: 12, marginTop: 18 },
  mCancel: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: "center", backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line },
  mCancelT: { color: C.text, fontWeight: "600" },
  mOk: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: "center", backgroundColor: C.e2 },
  mOkT: { color: "#fff", fontWeight: "700" },
  dRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line, gap: 12 },
  dK: { color: C.muted, fontSize: 13 },
  dV: { color: C.text, fontSize: 14, fontWeight: "700", flexShrink: 1, textAlign: "right" },
});

// One line about the user's Naira cards for the Cards tab.
function nairaSummary(n) {
  const v = (n.cards || []).find((c) => c.type === "virtual");
  const p = (n.cards || []).find((c) => c.type === "physical" && c.status !== "pending");
  const r = (n.requests || []).find((x) => x.status === "requested" || x.status === "dispatched");
  const parts = [];
  parts.push(v ? `Virtual ${v.status === "active" ? "active" : v.status} •••• ${v.last_4}` : "Get a virtual card");
  if (p) parts.push(`Physical ${p.status} •••• ${p.last_4}`);
  else if (r) parts.push(r.status === "dispatched" ? "Physical on the way, tap to activate" : "Physical card being prepared");
  else if (n.physical_enabled) parts.push("Order a physical card");
  return parts.join("  ·  ");
}

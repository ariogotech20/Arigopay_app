import React, { useState, useCallback, useRef } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, ActivityIndicator, RefreshControl, Modal } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { api } from "../api/client";
import PinSheet from "../components/PinSheet";
import AddressFields, { addressComplete } from "../components/AddressFields";
import { fmtDob, isoDob } from "../utils/dob";

const ngn = (n) => "₦" + Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const GREEN = ["#065f46", "#0f766e", "#134e4a"];

// Naira (Verve) cards: no funding needed, every payment comes from the wallet.
export default function NairaCardScreen({ navigation }) {
  const [st, setSt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const [pinOpen, setPinOpen] = useState(false);
  const [pinTitle, setPinTitle] = useState("");
  const pending = useRef(null);

  const [setupOpen, setSetupOpen] = useState(false); // address / dob for first card
  const [addr, setAddr] = useState({ house_no: "", street: "", state: "", city: "" });
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [orderOpen, setOrderOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [activateOpen, setActivateOpen] = useState(false);
  const [last4, setLast4] = useState("");
  const [pinChangeOpen, setPinChangeOpen] = useState(false);
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [details, setDetails] = useState(null);

  const load = useCallback(async () => {
    try {
      const r = await api.nairaCard();
      setSt(r);
    } catch (e) {
      Alert.alert("Naira card", e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const virtual = st?.cards?.find((c) => c.type === "virtual");
  const physical = st?.cards?.find((c) => c.type === "physical" && c.status !== "pending");
  const openReq = st?.requests?.find((r) => r.status === "requested" || r.status === "dispatched");

  const extra = () => {
    const b = {};
    if (st?.needs_address) Object.assign(b, addr);
    if (st?.needs_dob) { b.date_of_birth = isoDob(dob); b.gender = gender; }
    return b;
  };
  const extrasOk = () => {
    if (st?.needs_address && !addressComplete(addr)) { Alert.alert("Address", "Enter your house number, street, state and city."); return false; }
    if (st?.needs_dob && (!isoDob(dob) || !gender)) { Alert.alert("Date of birth", "Enter your date of birth (DD/MM/YYYY) and gender as on your BVN."); return false; }
    return true;
  };

  const askPin = (title, fn) => { pending.current = fn; setPinTitle(title); setPinOpen(true); };
  const onPin = async (pin) => {
    const fn = pending.current;
    if (!fn) return;
    setBusy(true);
    try {
      const r = await fn(pin);
      setPinOpen(false);
      if (r?.card) { setDetails(r.card); setTimeout(() => setDetails(null), 60000); }
      else if (r?.message) Alert.alert("Done", r.message);
      if (r && r.cards) setSt(r); else load();
    } catch (e) {
      setPinOpen(false);
      if (e.data?.needs_address || e.data?.needs_dob) { setSetupOpen(true); load(); }
      Alert.alert("Naira card", e.message);
    } finally {
      setBusy(false);
    }
  };

  const simple = async (fn) => {
    setBusy(true);
    try { const r = await fn(); if (r?.message) Alert.alert("Done", r.message); if (r?.cards) setSt(r); else load(); }
    catch (e) { Alert.alert("Naira card", e.message); }
    finally { setBusy(false); }
  };

  const createVirtual = () => {
    if ((st?.needs_address || st?.needs_dob) && !setupOpen) { setSetupOpen(true); return; }
    if (!extrasOk()) return;
    setSetupOpen(false);
    askPin(`Pay ${ngn(st?.virtual_fee)} for your Naira card`, (pin) => api.nairaCreate({ pin, ...extra() }));
  };

  const orderPhysical = () => {
    if (!addressComplete(addr)) return Alert.alert("Delivery address", "Enter your house number, street, state and city.");
    if (st?.needs_dob && (!isoDob(dob) || !gender)) return Alert.alert("Date of birth", "Enter your date of birth and gender as on your BVN.");
    setOrderOpen(false);
    const b = { ...addr, phone };
    if (st?.needs_dob) { b.date_of_birth = isoDob(dob); b.gender = gender; }
    askPin(`Pay ${ngn(st?.physical_fee)} for your card and delivery`, (pin) => api.nairaPhysical({ pin, ...b }));
  };

  const activate = () => {
    if (!/^\d{4}$/.test(last4)) return Alert.alert("Activate", "Enter the last 4 digits printed on your card.");
    setActivateOpen(false);
    askPin("Activate your card", (pin) => api.nairaActivate({ request_id: openReq.id, last4, pin }));
  };

  const changePin = () => {
    if (!/^\d{4}$/.test(oldPin) || !/^\d{4}$/.test(newPin)) return Alert.alert("Card PIN", "Enter your current and new 4 digit card PIN.");
    setPinChangeOpen(false);
    simple(() => api.nairaChangePin({ card_id: physical.id, old_pin: oldPin, new_pin: newPin }));
    setOldPin(""); setNewPin("");
  };

  const closeCard = (card) => Alert.alert("Close card", "Close this card for good? You can get a new one later.", [
    { text: "Cancel", style: "cancel" },
    { text: "Close card", style: "destructive", onPress: () => askPin("Close card", (pin) => api.nairaTerminate({ card_id: card.id, pin, reason: "lost" })) },
  ]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={C.e1} /></View>;

  const CardFace = ({ c, label }) => (
    <LinearGradient colors={GREEN} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.brand}>ARIGO<Text style={{ color: "#86efac" }}>PAY</Text>  <Text style={styles.small}>{label}</Text></Text>
        <Text style={styles.small}>{c.status === "active" ? "ACTIVE" : c.status.toUpperCase()}</Text>
      </View>
      <Text style={styles.pan}>{details && details._id === c.id ? String(details.card_number).replace(/(\d{4})(?=\d)/g, "$1 ") : `**** **** **** ${c.last_4 || "----"}`}</Text>
      <View style={styles.row}>
        <View><Text style={styles.small}>CARD HOLDER</Text><Text style={styles.holder}>{c.name}</Text></View>
        <View><Text style={styles.small}>VALID THRU</Text><Text style={styles.holder}>{c.expiry || "--/--"}</Text></View>
        <Text style={styles.verve}>Verve</Text>
      </View>
    </LinearGradient>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.e1} />}>
        <View style={styles.head}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          <Text style={styles.title}>Naira Card</Text>
        </View>
        <Text style={styles.sub}>Pay at any POS, ATM or website in Nigeria. It spends straight from your wallet ({ngn(st?.wallet_balance)}), so there is nothing to fund.</Text>

        {!st?.enabled ? (
          <View style={styles.lock}><Ionicons name="time-outline" size={36} color={C.muted} /><Text style={styles.lockT}>Coming soon</Text></View>
        ) : !st?.tier2 ? (
          <View style={styles.lock}>
            <Ionicons name="shield-checkmark-outline" size={36} color={C.e1} />
            <Text style={styles.lockT}>Verify to get a Naira card</Text>
            <Pressable style={styles.btn} onPress={() => navigation.navigate("Kyc")}><Text style={styles.btnT}>Complete Tier 2</Text></Pressable>
          </View>
        ) : (
          <>
            <Text style={styles.section}>Virtual card</Text>
            {virtual ? (
              <>
                <CardFace c={virtual} label="VIRTUAL" />
                {details && details._id === virtual.id && (
                  <View style={styles.detail}><Text style={styles.detailT}>Expiry {details.expiry_month}/{String(details.expiry_year).slice(-2)}   CVV {details.cvv}</Text><Text style={styles.hint}>Hidden again in 60 seconds.</Text></View>
                )}
                <View style={styles.actions}>
                  <Act icon="eye" label="Details" onPress={() => askPin("Show card details", async (pin) => { const r = await api.nairaDetails({ card_id: virtual.id, pin }); r.card._id = virtual.id; return r; })} />
                  <Act icon="snow" label={virtual.status === "active" ? "Freeze" : "Unfreeze"} onPress={() => simple(() => api.nairaToggle(virtual.id))} />
                  <Act icon="close-circle" label="Close" danger onPress={() => closeCard(virtual)} />
                </View>
              </>
            ) : (
              <Pressable style={styles.add} onPress={createVirtual} disabled={busy}>
                <Ionicons name="add-circle" size={20} color={C.e1} /><Text style={styles.addT}>Get a virtual Naira card ({ngn(st?.virtual_fee)})</Text>
              </Pressable>
            )}

            {(st?.physical_enabled || physical || openReq) && <Text style={styles.section}>Physical card</Text>}
            {physical ? (
              <>
                <CardFace c={physical} label="PHYSICAL" />
                <View style={styles.actions}>
                  <Act icon="snow" label={physical.status === "active" ? "Freeze" : "Unfreeze"} onPress={() => simple(() => api.nairaToggle(physical.id))} />
                  <Act icon="key" label="Change PIN" onPress={() => setPinChangeOpen(true)} />
                  {st?.pin_in_app
                    ? <Act icon="keypad" label="Show PIN" onPress={() => askPin("Show card PIN", async (pin) => { const r = await api.nairaShowPin({ card_id: physical.id, pin }); return { message: `Your card PIN: ${r.card_pin}\n\n${r.message}` }; })} />
                    : <Act icon="chatbox" label="Resend PIN" onPress={() => simple(() => api.nairaResendPin(physical.id))} />}
                  <Act icon="alert-circle" label="Lost" danger onPress={() => closeCard(physical)} />
                </View>
              </>
            ) : openReq?.status === "dispatched" ? (
              <View style={styles.box}>
                <Text style={styles.boxT}>Your card is on the way{openReq.tracking ? `: ${openReq.tracking}` : ""}.</Text>
                <Pressable style={styles.btn} onPress={() => setActivateOpen(true)}><Text style={styles.btnT}>I have my card. Activate it</Text></Pressable>
              </View>
            ) : openReq ? (
              <View style={styles.box}><Text style={styles.boxT}>We are preparing your card for delivery to {openReq.address}.</Text></View>
            ) : st?.physical_enabled ? (
              <Pressable style={styles.add} onPress={() => setOrderOpen(true)} disabled={busy}>
                <Ionicons name="card" size={20} color={C.e1} /><Text style={styles.addT}>Order a physical card ({ngn(st?.physical_fee)} with delivery)</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </ScrollView>

      {/* First card: address / date of birth */}
      <Sheet visible={setupOpen} title="A few details first" onClose={() => setSetupOpen(false)} onOk={createVirtual} okText="Continue">
        {st?.needs_address && <AddressFields value={addr} onChange={setAddr} inputStyle={styles.input} labelStyle={styles.label} />}
        {st?.needs_dob && <DobGender dob={dob} setDob={setDob} gender={gender} setGender={setGender} />}
      </Sheet>

      <Sheet visible={orderOpen} title="Delivery address" onClose={() => setOrderOpen(false)} onOk={orderPhysical} okText={`Pay ${ngn(st?.physical_fee)}`}>
        <AddressFields value={addr} onChange={setAddr} inputStyle={styles.input} labelStyle={styles.label} />
        <Text style={styles.label}>Phone for delivery</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="080..." placeholderTextColor={C.muted} />
        {st?.needs_dob && <DobGender dob={dob} setDob={setDob} gender={gender} setGender={setGender} />}
      </Sheet>

      <Sheet visible={activateOpen} title="Activate your card" onClose={() => setActivateOpen(false)} onOk={activate} okText="Activate">
        <Text style={styles.label}>Last 4 digits on the card</Text>
        <TextInput style={styles.input} value={last4} onChangeText={(x) => setLast4(x.replace(/\D/g, "").slice(0, 4))} keyboardType="number-pad" maxLength={4} />
        <Text style={styles.hint}>{st?.pin_in_app ? "After activation, tap Show PIN to see your card PIN." : "Your card PIN will come to your phone by SMS."}</Text>
      </Sheet>

      <Sheet visible={pinChangeOpen} title="Change card PIN" onClose={() => setPinChangeOpen(false)} onOk={changePin} okText="Change PIN">
        <Text style={styles.label}>Current card PIN</Text>
        <TextInput style={styles.input} value={oldPin} onChangeText={(x) => setOldPin(x.replace(/\D/g, "").slice(0, 4))} keyboardType="number-pad" secureTextEntry maxLength={4} />
        <Text style={styles.label}>New card PIN</Text>
        <TextInput style={styles.input} value={newPin} onChangeText={(x) => setNewPin(x.replace(/\D/g, "").slice(0, 4))} keyboardType="number-pad" secureTextEntry maxLength={4} />
      </Sheet>

      <PinSheet visible={pinOpen} busy={busy} onClose={() => setPinOpen(false)} onSubmit={onPin} title={pinTitle} subtitle="Enter your transaction PIN" />
    </View>
  );
}

function DobGender({ dob, setDob, gender, setGender }) {
  return (
    <>
      <Text style={styles.label}>Date of birth (DD/MM/YYYY, as on BVN)</Text>
      <TextInput style={styles.input} value={dob} onChangeText={(x) => setDob(fmtDob(x))} keyboardType="number-pad" placeholder="DD/MM/YYYY" placeholderTextColor={C.muted} maxLength={10} />
      <Text style={styles.label}>Gender</Text>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {["male", "female"].map((g) => (
          <Pressable key={g} onPress={() => setGender(g)} style={[styles.input, { flex: 1, alignItems: "center", borderColor: gender === g ? C.e1 : C.line }]}>
            <Text style={{ color: gender === g ? C.e1 : C.text, fontWeight: "700" }}>{g === "male" ? "Male" : "Female"}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

function Sheet({ visible, title, children, onClose, onOk, okText }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.mWrap}>
        <View style={styles.mCard}>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 520 }}>
            <Text style={styles.mTitle}>{title}</Text>
            {children}
          </ScrollView>
          <View style={styles.mBtns}>
            <Pressable style={styles.mCancel} onPress={onClose}><Text style={{ color: C.text, fontWeight: "700" }}>Cancel</Text></Pressable>
            <Pressable style={[styles.mCancel, { backgroundColor: C.e1, borderColor: C.e1 }]} onPress={onOk}><Text style={{ color: "#fff", fontWeight: "700" }}>{okText}</Text></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Act({ icon, label, onPress, danger }) {
  return (
    <Pressable style={styles.act} onPress={onPress}>
      <View style={styles.actIcon}><Ionicons name={icon} size={20} color={danger ? "#f87171" : C.e1} /></View>
      <Text style={styles.actL}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "700" },
  sub: { color: C.muted, fontSize: 13, lineHeight: 19, marginBottom: 8 },
  section: { color: C.text, fontSize: 15, fontWeight: "700", marginTop: 22, marginBottom: 10 },
  lock: { alignItems: "center", gap: 10, paddingVertical: 40 },
  lockT: { color: C.text, fontSize: 16, fontWeight: "700" },
  card: { borderRadius: 20, padding: 20, minHeight: 172, justifyContent: "space-between" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  brand: { color: "#fff", fontSize: 16, fontWeight: "800" },
  small: { color: "rgba(255,255,255,0.75)", fontSize: 10, fontWeight: "700" },
  pan: { color: "#fff", fontSize: 18, letterSpacing: 2, marginVertical: 16, fontWeight: "600" },
  holder: { color: "#fff", fontSize: 12, fontWeight: "700", textTransform: "uppercase" },
  verve: { color: "#fff", fontSize: 18, fontWeight: "800", fontStyle: "italic" },
  detail: { backgroundColor: C.ink2, borderRadius: 12, padding: 12, marginTop: 10, borderWidth: 1, borderColor: C.line },
  detailT: { color: C.text, fontSize: 14, fontWeight: "700" },
  actions: { flexDirection: "row", justifyContent: "space-around", marginTop: 14 },
  act: { alignItems: "center", gap: 6, width: "23%" },
  actIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  actL: { color: C.muted, fontSize: 11.5 },
  add: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: C.e1, borderStyle: "dashed", backgroundColor: "rgba(22,103,224,0.06)" },
  addT: { color: C.e1, fontSize: 14, fontWeight: "700", flexShrink: 1 },
  box: { backgroundColor: C.ink2, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: C.line, gap: 12 },
  boxT: { color: C.text, fontSize: 14, lineHeight: 20 },
  btn: { backgroundColor: C.e1, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 18, alignItems: "center" },
  btnT: { color: "#fff", fontWeight: "700" },
  mWrap: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 24 },
  mCard: { backgroundColor: C.ink2, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 20 },
  mTitle: { color: C.text, fontSize: 18, fontWeight: "800", marginBottom: 4 },
  label: { color: C.muted, fontSize: 12.5, marginTop: 14, marginBottom: 8 },
  input: { backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, color: C.text, fontSize: 16 },
  hint: { color: C.muted, fontSize: 12, marginTop: 8 },
  mBtns: { flexDirection: "row", gap: 12, marginTop: 18 },
  mCancel: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: "center", backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line },
});

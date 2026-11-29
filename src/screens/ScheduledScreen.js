import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ActivityIndicator, ScrollView, Modal, FlatList } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { C, GRAD } from "../theme";
import { api } from "../api/client";
import PinSheet from "../components/PinSheet";

const ngn = (n) => "₦" + Number(n || 0).toLocaleString("en-NG");
const KINDS = [["airtime", "Airtime"], ["data", "Data"], ["wallet", "Arigo Pay"], ["bank", "Bank"]];
const FREQS = [["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"]];
const NETS = [["mtn", "MTN"], ["airtel", "Airtel"], ["glo", "Glo"], ["9mobile", "9mobile"]];
const HOURS = [6, 7, 8, 9, 10, 12, 14, 16, 18, 20];
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

// Repeat airtime, data, Arigo transfers and bank transfers.
export default function ScheduledScreen({ navigation }) {
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    try { const r = await api.scheduled(); setList(r.schedules || []); } catch (e) { setList([]); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const act = (item, action) => {
    const go = async () => {
      try { const r = await api.scheduledAction(item.id, action); Alert.alert("Done", r.message); load(); }
      catch (e) { Alert.alert("Couldn't update", e.message); }
    };
    if (action === "cancel") Alert.alert("Cancel schedule", "Stop this scheduled payment for good?", [{ text: "Keep", style: "cancel" }, { text: "Cancel it", style: "destructive", onPress: go }]);
    else go();
  };

  const when = (s) => { const d = new Date(String(s).replace(" ", "T")); return isNaN(d) ? s : d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); };

  return (
    <View style={st.wrap}>
      <View style={st.head}>
        <Pressable onPress={() => navigation.goBack()} style={st.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
        <Text style={st.title}>Scheduled payments</Text>
        <Pressable onPress={() => setOpen(true)} style={[st.back, { marginLeft: "auto" }]}><Ionicons name="add" size={22} color={C.e1} /></Pressable>
      </View>
      {list === null ? <ActivityIndicator color={C.e1} style={{ marginTop: 40 }} /> : (
        <FlatList
          data={list}
          keyExtractor={(x) => String(x.id)}
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", marginTop: 40 }}>
              <Ionicons name="calendar-outline" size={42} color={C.muted} />
              <Text style={st.empty}>Repeat airtime, data or transfers automatically.</Text>
              <Pressable onPress={() => setOpen(true)} style={st.addBtn}><Text style={{ color: "#fff", fontWeight: "800" }}>New schedule</Text></Pressable>
            </View>
          }
          renderItem={({ item }) => (
            <View style={st.card}>
              <Text style={st.cardT}>{item.title}</Text>
              <Text style={st.sub}>{item.frequency_label} • {item.status === "active" ? "Next: " + when(item.next_run_at) : "Paused"}</Text>
              {!!item.last_status && <Text style={[st.sub, item.last_status !== "success" && { color: "#B45309" }]}>Last: {item.last_status === "success" ? "Sent" : item.last_message}</Text>}
              <View style={st.btnRow}>
                {item.status === "active"
                  ? <Pressable onPress={() => act(item, "pause")} style={st.smBtn}><Text style={st.smT}>Pause</Text></Pressable>
                  : <Pressable onPress={() => act(item, "resume")} style={st.smBtn}><Text style={[st.smT, { color: "#15803D" }]}>Resume</Text></Pressable>}
                <Pressable onPress={() => act(item, "cancel")} style={st.smBtn}><Text style={[st.smT, { color: "#DC2626" }]}>Cancel</Text></Pressable>
              </View>
            </View>
          )}
        />
      )}
      <NewSchedule visible={open} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />
    </View>
  );
}

function Chips({ items, value, onChange }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {items.map(([k, label]) => (
        <Pressable key={k} onPress={() => onChange(k)} style={[st.chip, value === k && st.chipOn]}>
          <Text style={[st.chipT, value === k && { color: "#fff" }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function NewSchedule({ visible, onClose, onSaved }) {
  const [kind, setKind] = useState("airtime");
  const [freq, setFreq] = useState("monthly");
  const [net, setNet] = useState("mtn");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [plans, setPlans] = useState([]);
  const [plan, setPlan] = useState(null);
  const [banks, setBanks] = useState([]);
  const [bank, setBank] = useState(null);
  const [acct, setAcct] = useState("");
  const [acctName, setAcctName] = useState("");
  const [pick, setPick] = useState(null); // "plan" | "bank"
  const [startOffset, setStartOffset] = useState(0);
  const [hour, setHour] = useState(9);
  const [pinOpen, setPinOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    api.dataPlans().then((r) => setPlans(r.plans || [])).catch(() => {});
    api.banks().then((r) => { const d = r.data || r.banks || []; setBanks(Array.isArray(d) ? d : Object.values(d)); }).catch(() => {});
  }, [visible]);

  useEffect(() => {
    setAcctName("");
    if (!bank || !/^\d{10}$/.test(acct)) return;
    api.resolveAccount(bank.code, acct).then((r) => setAcctName(r.account_name || "")).catch(() => setAcctName(""));
  }, [bank, acct]);

  const netPlans = plans.filter((p) => String(p.network || "").toLowerCase() === net);
  const start = new Date(); start.setDate(start.getDate() + startOffset);

  const next = () => {
    if ((kind === "airtime" || kind === "data") && !/^0\d{10}$/.test(phone)) return Alert.alert("Phone", "Enter an 11 digit phone number.");
    if (kind === "data" && !plan) return Alert.alert("Plan", "Choose a data plan.");
    if (kind === "wallet" && !/^0\d{10}$/.test(recipient)) return Alert.alert("Recipient", "Enter the recipient's Arigo Pay phone number.");
    if (kind === "bank" && (!bank || !acctName)) return Alert.alert("Bank account", "Choose a bank and enter a valid account number.");
    if (kind !== "data" && Number(amount) < (kind === "airtime" ? 50 : 100)) return Alert.alert("Amount", kind === "airtime" ? "Minimum is ₦50." : "Minimum is ₦100.");
    setPinOpen(true);
  };

  const save = async (pin) => {
    const body = { kind, frequency: freq, start_date: ymd(start), run_hour: hour, pin, amount: Number(amount || plan?.price || 0) };
    if (kind === "airtime" || kind === "data") Object.assign(body, { network: net, phone });
    if (kind === "data") Object.assign(body, { plan_code: plan.plan_code || plan.id, plan_name: plan.name });
    if (kind === "wallet") body.recipient = recipient;
    if (kind === "bank") Object.assign(body, { bank_code: bank.code, bank_name: bank.name, account_number: acct, account_name: acctName });
    setSaving(true);
    try {
      const r = await api.createScheduled(body);
      setPinOpen(false);
      Alert.alert("Scheduled", r.message);
      setPhone(""); setAmount(""); setRecipient(""); setPlan(null); setAcct(""); setBank(null);
      onSaved();
    } catch (e) { setPinOpen(false); Alert.alert("Couldn't schedule", e.message); }
    finally { setSaving(false); }
  };

  const list = pick === "plan" ? netPlans.map((p) => ({ key: String(p.plan_code || p.id), label: `${p.name} • ${ngn(p.price || p.selling_price)}`, v: p }))
    : banks.map((b) => ({ key: String(b.code), label: b.name, v: b }));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.mWrap}><View style={st.mCard}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ maxHeight: 600 }}>
          <Text style={st.mTitle}>New scheduled payment</Text>
          <Text style={st.label}>What to pay</Text>
          <Chips items={KINDS} value={kind} onChange={setKind} />

          {(kind === "airtime" || kind === "data") && (<>
            <Text style={st.label}>Network</Text>
            <Chips items={NETS} value={net} onChange={(x) => { setNet(x); setPlan(null); }} />
            <Text style={st.label}>Phone number</Text>
            <TextInput style={st.input} value={phone} onChangeText={(x) => setPhone(x.replace(/\D/g, "").slice(0, 11))} keyboardType="phone-pad" placeholder="08012345678" placeholderTextColor={C.muted} />
          </>)}
          {kind === "data" && (<>
            <Text style={st.label}>Data plan</Text>
            <Pressable style={[st.input, st.select]} onPress={() => setPick("plan")}>
              <Text style={{ color: plan ? C.text : C.muted, flex: 1 }} numberOfLines={1}>{plan ? `${plan.name} • ${ngn(plan.price || plan.selling_price)}` : "Choose a plan"}</Text>
              <Ionicons name="chevron-down" size={18} color={C.muted} />
            </Pressable>
          </>)}
          {kind === "wallet" && (<>
            <Text style={st.label}>Recipient's Arigo Pay phone number</Text>
            <TextInput style={st.input} value={recipient} onChangeText={(x) => setRecipient(x.replace(/\D/g, "").slice(0, 11))} keyboardType="phone-pad" placeholder="08012345678" placeholderTextColor={C.muted} />
          </>)}
          {kind === "bank" && (<>
            <Text style={st.label}>Bank</Text>
            <Pressable style={[st.input, st.select]} onPress={() => setPick("bank")}>
              <Text style={{ color: bank ? C.text : C.muted, flex: 1 }} numberOfLines={1}>{bank ? bank.name : "Choose bank"}</Text>
              <Ionicons name="chevron-down" size={18} color={C.muted} />
            </Pressable>
            <Text style={st.label}>Account number</Text>
            <TextInput style={st.input} value={acct} onChangeText={(x) => setAcct(x.replace(/\D/g, "").slice(0, 10))} keyboardType="number-pad" />
            {!!acctName && <Text style={{ color: "#15803D", fontWeight: "700", marginTop: 6 }}>{acctName}</Text>}
          </>)}
          {kind !== "data" && (<>
            <Text style={st.label}>Amount (₦)</Text>
            <TextInput style={st.input} value={amount} onChangeText={(x) => setAmount(x.replace(/\D/g, ""))} keyboardType="number-pad" />
          </>)}

          <Text style={st.label}>How often</Text>
          <Chips items={FREQS} value={freq} onChange={setFreq} />
          <Text style={st.label}>Starts</Text>
          <Chips items={[[0, "Today"], [1, "Tomorrow"], [7, "In a week"]]} value={startOffset} onChange={setStartOffset} />
          <Text style={st.label}>Time</Text>
          <Chips items={HOURS.map((h) => [h, (h % 12 || 12) + (h < 12 ? " AM" : " PM")])} value={hour} onChange={setHour} />
          <Text style={st.hint}>First payment: {start.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} at {(hour % 12 || 12) + (hour < 12 ? " AM" : " PM")}. Each payment uses your wallet balance and daily limit, and we email you after it runs.</Text>

          <View style={{ flexDirection: "row", gap: 10, marginTop: 20 }}>
            <Pressable onPress={onClose} style={[st.smBtn, { flex: 1, paddingVertical: 14 }]}><Text style={st.smT}>Cancel</Text></Pressable>
            <Pressable onPress={next} style={{ flex: 1 }}>
              <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ borderRadius: 12, paddingVertical: 14, alignItems: "center" }}>
                <Text style={{ color: "#fff", fontWeight: "800" }}>Continue</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </ScrollView>
      </View></View>

      <Modal visible={!!pick} transparent animationType="slide" onRequestClose={() => setPick(null)}>
        <View style={st.mWrap}><View style={st.mCard}>
          <Text style={st.mTitle}>{pick === "plan" ? "Choose a plan" : "Choose bank"}</Text>
          <FlatList data={list} keyExtractor={(x) => x.key} style={{ maxHeight: 440 }}
            ListEmptyComponent={<Text style={st.hint}>Loading...</Text>}
            renderItem={({ item }) => (
              <Pressable style={st.opt} onPress={() => { pick === "plan" ? setPlan(item.v) : setBank(item.v); setPick(null); }}>
                <Text style={{ color: C.text, fontSize: 15 }}>{item.label}</Text>
              </Pressable>
            )} />
          <Pressable onPress={() => setPick(null)} style={[st.smBtn, { marginTop: 12, paddingVertical: 13 }]}><Text style={st.smT}>Close</Text></Pressable>
        </View></View>
      </Modal>

      <PinSheet visible={pinOpen} busy={saving} onClose={() => setPinOpen(false)} onSubmit={save} title="Confirm schedule" subtitle="Enter your transaction PIN" />
    </Modal>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.ink },
  head: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 56, paddingHorizontal: 20 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.line },
  title: { color: C.text, fontSize: 20, fontWeight: "800" },
  card: { backgroundColor: C.ink2, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line, marginBottom: 12 },
  cardT: { color: C.text, fontWeight: "800", fontSize: 15 },
  sub: { color: C.muted, fontSize: 12.5, marginTop: 4 },
  btnRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  smBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.ink, alignItems: "center" },
  smT: { color: C.text, fontWeight: "700" },
  empty: { color: C.muted, marginTop: 12, textAlign: "center" },
  addBtn: { marginTop: 16, backgroundColor: C.e1, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12 },
  label: { color: C.muted, fontSize: 12.5, marginTop: 16, marginBottom: 8 },
  input: { backgroundColor: C.ink, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, color: C.text, fontSize: 16 },
  select: { flexDirection: "row", alignItems: "center" },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.ink },
  chipOn: { backgroundColor: C.e1, borderColor: C.e1 },
  chipT: { color: C.text, fontSize: 13.5, fontWeight: "600" },
  hint: { color: C.muted, fontSize: 12, marginTop: 12, lineHeight: 18 },
  mWrap: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" },
  mCard: { backgroundColor: C.ink2, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 34 },
  mTitle: { color: C.text, fontSize: 18, fontWeight: "800" },
  opt: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
});

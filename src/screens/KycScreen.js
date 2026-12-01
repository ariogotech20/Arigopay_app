import React, { useState, useCallback } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C } from "../theme";
import { api } from "../api/client";
import AddressFields, { addressComplete } from "../components/AddressFields";
import NinPhotoPicker, { appendPhoto } from "../components/NinPhotoPicker";
import { fmtDob, isoDob, fromIso } from "../utils/dob";
import FaceCheckModal from "../components/FaceCheckModal";

export default function KycScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [tier2, setTier2] = useState(false);
  const [kycStatus, setKycStatus] = useState("unverified");
  const [bvn, setBvn] = useState("");
  const [nin, setNin] = useState("");
  const [addr, setAddr] = useState({ house_no: "", street: "", state: "", city: "" });
  const [photo, setPhoto] = useState(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [docType, setDocType] = useState("");
  const [docDate, setDocDate] = useState(""); // DD/MM/YYYY
  const [addrDoc, setAddrDoc] = useState(null);
  const [hasAddrDoc, setHasAddrDoc] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [faceCfg, setFaceCfg] = useState({ enabled: false, required: false, done: false });
  const [faceOk, setFaceOk] = useState(false);   // passed in this visit for the NIN typed
  const [faceOpen, setFaceOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.kycStatus();
      setTier2(!!r.is_tier2);
      if (r.face) setFaceCfg({ enabled: !!r.face.enabled, required: !!r.face.required, done: !!r.face.done });
      setKycStatus(r.record?.status === "rejected" ? "rejected" : (r.kyc_status || r.record?.status || "unverified"));
      const rec = r.record || {};
      setHasPhoto(!!rec.has_photo);
      if (r.dob) setDob((d) => d || fromIso(r.dob));
      if (r.gender) setGender((g) => g || String(r.gender).toLowerCase());
      setHasAddrDoc(!!rec.has_address_doc);
      if (rec.address_doc_type) setDocType((t) => t || rec.address_doc_type);
      if (rec.address_doc_date) setDocDate((d) => d || fromIso(rec.address_doc_date));
      setReason(rec.status === "rejected" ? (rec.rejection_reason || "") : "");
      setAddr((a) => ({
        house_no: a.house_no || rec.house_no || "",
        street: a.street || rec.street || "",
        state: a.state || rec.state || "",
        city: a.city || rec.city || "",
      }));
    } catch (e) {}
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const submit = async () => {
    const b = bvn.replace(/\D/g, ""), n = nin.replace(/\D/g, "");
    if (!/^22\d{9}$/.test(b)) return Alert.alert("Check BVN", "Enter a valid 11 digit BVN (it starts with 22).");
    if (!/^\d{11}$/.test(n)) return Alert.alert("Check NIN", "Enter a valid 11 digit NIN.");
    if (!addressComplete(addr)) return Alert.alert("Check address", "Enter your house number, street, state and city.");
    if (!isoDob(dob) || !gender) return Alert.alert("Date of birth and gender", "Enter your date of birth (DD/MM/YYYY) and gender as they are on your BVN.");
    if (!photo && !hasPhoto) return Alert.alert("NIN photo needed", "Add a clear photo of your NIN slip or NIN card.");
    if (!docType) return Alert.alert("Proof of address", "Choose utility bill, bank statement or tenancy agreement.");
    const dIso = isoDob(docDate);
    if (!dIso) return Alert.alert("Proof of address", "Enter the date on the document (DD/MM/YYYY).");
    const limit = new Date(); limit.setMonth(limit.getMonth() - 3); limit.setHours(0, 0, 0, 0);
    const dd = new Date(dIso + "T00:00:00");
    if (dd > new Date()) return Alert.alert("Proof of address", "The document date cannot be in the future.");
    if (dd < limit) return Alert.alert("Proof of address", "The document must be dated within the last 3 months.");
    if (!addrDoc && !hasAddrDoc) return Alert.alert("Proof of address", "Add a clear photo of your proof of address.");
    if (faceCfg.required && !faceOk && !faceCfg.done) return Alert.alert("Face scan needed", "Please do the live face scan before you submit.", [
      { text: "Later", style: "cancel" }, { text: "Start face scan", onPress: startFace }]);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("bvn", b);
      fd.append("nin", n);
      fd.append("house_no", addr.house_no.trim());
      fd.append("street", addr.street.trim());
      fd.append("state", addr.state);
      fd.append("city", addr.city.trim());
      fd.append("date_of_birth", isoDob(dob));
      fd.append("gender", gender);
      appendPhoto(fd, "nin_photo", photo);
      fd.append("address_doc_type", docType);
      fd.append("address_doc_date", dIso);
      appendPhoto(fd, "address_doc", addrDoc);
      const r = await api.kycSubmit(fd);
      setHasPhoto(true); setPhoto(null); setHasAddrDoc(true); setAddrDoc(null);
      Alert.alert("Submitted", r.message || "Your Tier 2 KYC is under review.", [{ text: "OK", onPress: () => { setKycStatus("pending"); setReason(""); } }]);
    } catch (e) {
      const msg = e.message || "Could not submit. Please try again.";
      if (e.data && e.data.needs_face) {
        Alert.alert("Face scan needed", msg, [{ text: "Later", style: "cancel" }, { text: "Start face scan", onPress: startFace }]);
        return;
      }
      Alert.alert("Couldn't submit", msg);
    } finally { setBusy(false); }
  };

  const startFace = () => {
    const n = nin.replace(/\D/g, "");
    if (!/^\d{11}$/.test(n)) return Alert.alert("Enter your NIN", "Type your 11 digit NIN first. We match your face with your NIN photo.");
    setFaceOpen(true);
  };

  const statusColor = tier2 ? C.mint : kycStatus === "pending" ? "#F5B942" : C.muted;
  const statusText = tier2 ? "Verified, Tier 2" : kycStatus === "pending" ? "Under review" : kycStatus === "rejected" ? "Rejected, please resubmit" : "Not verified, Tier 1";

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 340 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={styles.head}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          <Text style={styles.title}>Verification</Text>
        </View>

        <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <Ionicons name="shield-checkmark" size={24} color="#fff" />
          <Text style={styles.heroT}>Tier 2 KYC</Text>
          <Text style={styles.heroS}>Unlocks bank transfers and virtual dollar cards.</Text>
          <View style={styles.badge}><View style={[styles.dot, { backgroundColor: statusColor }]} /><Text style={[styles.badgeT, { color: "#fff" }]}>{statusText}</Text></View>
        </LinearGradient>

        {loading ? <ActivityIndicator color={C.e1} style={{ marginTop: 30 }} />
          : tier2 ? (
            <View style={styles.doneBox}>
              <Ionicons name="checkmark-circle" size={40} color={C.mint} />
              <Text style={styles.doneT}>You're verified</Text>
              <Text style={styles.doneS}>Bank transfers and virtual cards are unlocked on your account.</Text>
            </View>
          ) : kycStatus === "pending" ? (
            <View style={styles.doneBox}>
              <Ionicons name="hourglass" size={38} color="#F5B942" />
              <Text style={styles.doneT}>Review in progress</Text>
              <Text style={styles.doneS}>Your details are with our compliance team. You can update and resubmit below if needed.</Text>
            </View>
          ) : kycStatus === "rejected" ? (
            <View style={styles.doneBox}>
              <Ionicons name="close-circle" size={38} color={C.rose || "#FF6B8B"} />
              <Text style={styles.doneT}>Verification not approved</Text>
              <Text style={styles.doneS}>{reason || "Please check your details and resubmit."}</Text>
            </View>
          ) : null}

        {!tier2 && (
          <>
            <Text style={styles.label}>Bank Verification Number (BVN)</Text>
            <TextInput style={styles.input} value={bvn} onChangeText={setBvn} keyboardType="number-pad"
              placeholder="11 digits (starts with 22)" placeholderTextColor={C.muted} maxLength={11} />

            <Text style={styles.label}>National Identity Number (NIN)</Text>
            <TextInput style={styles.input} value={nin} onChangeText={setNin} keyboardType="number-pad"
              placeholder="11 digits" placeholderTextColor={C.muted} maxLength={11} />

            <Text style={[styles.label, { marginTop: 22, color: C.text, fontWeight: "700" }]}>Residential address</Text>
            <AddressFields value={addr} onChange={setAddr} />

            <Text style={[styles.label, { marginTop: 22, color: C.text, fontWeight: "700" }]}>As shown on your BVN</Text>
            <Text style={styles.label}>Date of birth (DD/MM/YYYY)</Text>
            <TextInput style={styles.input} value={dob} onChangeText={(x) => setDob(fmtDob(x))} keyboardType="number-pad"
              placeholder="DD/MM/YYYY" placeholderTextColor={C.muted} maxLength={10} />
            <Text style={styles.label}>Gender</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              {["male", "female"].map((g) => (
                <Pressable key={g} onPress={() => setGender(g)} style={[styles.input, { flex: 1, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: gender === g ? C.e1 : "transparent" }]}>
                  <Text style={{ color: gender === g ? C.e1 : C.text, fontWeight: "700" }}>{g === "male" ? "Male" : "Female"}</Text>
                </Pressable>
              ))}
            </View>

            <NinPhotoPicker photo={photo} onChange={setPhoto} required={!hasPhoto}
              note={hasPhoto && !photo ? "A NIN photo is already on file. Add a new one only to replace it." : undefined} />

            <Text style={[styles.label, { marginTop: 22, color: C.text, fontWeight: "700" }]}>Proof of address (within 3 months)</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {[["utility_bill", "Utility bill"], ["bank_statement", "Bank statement"], ["tenancy_agreement", "Tenancy agreement"]].map(([k, lbl]) => (
                <Pressable key={k} onPress={() => setDocType(k)} style={[styles.input, { paddingHorizontal: 12, justifyContent: "center", borderWidth: 1, borderColor: docType === k ? C.e1 : "transparent" }]}>
                  <Text style={{ color: docType === k ? C.e1 : C.text, fontWeight: "700", fontSize: 13 }}>{lbl}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>Date on the document (DD/MM/YYYY)</Text>
            <TextInput style={styles.input} value={docDate} onChangeText={(x) => setDocDate(fmtDob(x))} keyboardType="number-pad"
              placeholder="DD/MM/YYYY" placeholderTextColor={C.muted} maxLength={10} />
            <NinPhotoPicker photo={addrDoc} onChange={setAddrDoc} required={!hasAddrDoc} label="Photo of your proof of address" fileName="address" what="document"
              note={hasAddrDoc && !addrDoc ? "A document is already on file. Add a new one only to replace it." : "Must show your name and the address above. Take a clear photo of the whole page."} />

            {faceCfg.enabled && (
              <>
                <Text style={[styles.label, { marginTop: 22, color: C.text, fontWeight: "700" }]}>
                  Live face scan{faceCfg.required ? " *" : ""}
                </Text>
                <View style={styles.faceBox}>
                  <Ionicons name={faceOk ? "checkmark-circle" : "happy-outline"} size={26} color={faceOk ? C.mint : C.e1} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.faceT}>{faceOk ? "Face verified" : "Match your face with your NIN photo"}</Text>
                    <Text style={styles.faceS}>{faceOk ? "You can now submit." : "Good light, no glasses or cap. Follow the moves on screen."}</Text>
                  </View>
                  <Pressable onPress={startFace} style={styles.faceBtn}><Text style={styles.faceBtnT}>{faceOk ? "Again" : "Start"}</Text></Pressable>
                </View>
              </>
            )}

            <Text style={styles.note}>Your BVN and NIN are used only for identity verification and are stored securely.</Text>

            <Pressable onPress={submit} disabled={busy} style={{ marginTop: 18, opacity: busy ? 0.7 : 1 }}>
              <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaT}>{kycStatus === "pending" ? "Update & resubmit" : "Submit for verification"}</Text>}
              </LinearGradient>
            </Pressable>
          </>
        )}
      </ScrollView>

      <FaceCheckModal visible={faceOpen} purpose="kyc" nin={nin.replace(/\D/g, "")}
        onClose={() => setFaceOpen(false)}
        onDone={() => { setFaceOpen(false); setFaceOk(true); Alert.alert("Face verified", "Your face matches your NIN photo. You can now submit."); }} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 18 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "700" },
  hero: { borderRadius: 20, padding: 20, gap: 6 },
  heroT: { color: "#fff", fontSize: 17, fontWeight: "800", marginTop: 4 },
  heroS: { color: "rgba(255,255,255,0.88)", fontSize: 12.5 },
  badge: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 10, backgroundColor: "rgba(0,0,0,0.18)", alignSelf: "flex-start", paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  badgeT: { fontSize: 12.5, fontWeight: "700" },
  doneBox: { alignItems: "center", gap: 8, paddingVertical: 26 },
  doneT: { color: C.text, fontSize: 17, fontWeight: "700" },
  doneS: { color: C.muted, fontSize: 13, textAlign: "center", maxWidth: "88%", lineHeight: 19 },
  label: { color: C.muted, fontSize: 12.5, marginTop: 16, marginBottom: 8 },
  input: { backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, color: C.text, fontSize: 16 },
  note: { color: C.muted, fontSize: 11.5, marginTop: 12, lineHeight: 17 },
  faceBox: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14 },
  faceT: { color: C.text, fontSize: 14, fontWeight: "700" },
  faceS: { color: C.muted, fontSize: 12, marginTop: 2 },
  faceBtn: { backgroundColor: C.e1, borderRadius: 11, paddingVertical: 9, paddingHorizontal: 16 },
  faceBtnT: { color: "#fff", fontWeight: "700", fontSize: 13.5 },
  cta: { borderRadius: 15, paddingVertical: 16, alignItems: "center" },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
});

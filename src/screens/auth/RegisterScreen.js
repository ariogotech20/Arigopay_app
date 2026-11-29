import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert, Linking } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C } from "../../theme";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../api/client";
import CrystalLogo from "../../components/CrystalLogo";
import AuthWaves from "../../components/AuthWaves";
import PinPad from "./PinPad";
import config from "../../../config";

// Email first: email -> code -> details (phone check under the phone box) -> PIN -> confirm PIN
const STEPS = ["email", "code", "form", "pin", "confirm"];
const digits = (v) => String(v || "").replace(/\D/g, "");

export default function RegisterScreen({ navigation }) {
  const { register, createPin } = useAuth();
  const [step, setStep] = useState("email");
  const [f, setF] = useState({ first_name:"", last_name:"", username:"", email:"", phone:"", password:"", confirm_password:"" });
  const [code, setCode] = useState("");
  const [emailToken, setEmailToken] = useState("");
  const [resendIn, setResendIn] = useState(0);

  // phone check
  const [phoneCode, setPhoneCode] = useState("");
  const [phoneSent, setPhoneSent] = useState(false);
  const [phoneToken, setPhoneToken] = useState("");
  const [phoneVerifiedFor, setPhoneVerifiedFor] = useState("");
  const [phoneNote, setPhoneNote] = useState({ text: "", ok: false });
  const [phoneResendIn, setPhoneResendIn] = useState(0);
  const [phoneBusy, setPhoneBusy] = useState(false);

  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [registered, setRegistered] = useState(false); // account already created -> never re-submit details
  const [showPw, setShowPw] = useState(false);
  const [showCpw, setShowCpw] = useState(false);
  const [agree, setAgree] = useState(false);
  const codeRef = useRef(null);
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const stepIndex = STEPS.indexOf(step);

  // countdown timers
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);
  useEffect(() => {
    if (phoneResendIn <= 0) return;
    const t = setTimeout(() => setPhoneResendIn(phoneResendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [phoneResendIn]);

  const phoneVerified = phoneVerifiedFor !== "" && digits(f.phone) === phoneVerifiedFor;

  // ---- Step 1: email ----
  const sendEmailCode = async () => {
    const email = f.email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return Alert.alert("Check your email", "Please enter a valid email address.");
    setBusy(true);
    try {
      await api.sendEmailOtp(email);
      setF((s) => ({ ...s, email }));
      setCode(""); setResendIn(60); setStep("code");
      setTimeout(() => codeRef.current && codeRef.current.focus(), 300);
    } catch (e) {
      Alert.alert("Couldn't send code", e.message);
    } finally { setBusy(false); }
  };

  // ---- Step 2: code ----
  const verifyEmailCode = async (value) => {
    const c = digits(value ?? code);
    if (c.length !== 6) return Alert.alert("Enter the code", "Please enter the 6 digit code we emailed you.");
    setBusy(true);
    try {
      const res = await api.verifyEmailOtp(f.email, c);
      setEmailToken(res.verification_token || "");
      setStep("form");
    } catch (e) {
      setCode("");
      Alert.alert("Code not accepted", e.message);
    } finally { setBusy(false); }
  };
  const onCodeChange = (v) => {
    const c = digits(v).slice(0, 6);
    setCode(c);
    if (c.length === 6 && !busy) verifyEmailCode(c);
  };

  // ---- Step 3: phone check ----
  const sendPhoneCode = async () => {
    const p = digits(f.phone);
    if (p.length < 10) return setPhoneNote({ text: "Please enter a valid phone number first.", ok: false });
    setPhoneBusy(true);
    try {
      const res = await api.sendPhoneOtp(p);
      setPhoneSent(true); setPhoneCode(""); setPhoneResendIn(60);
      setPhoneNote({ text: res.message || "We sent a 6 digit code to your phone.", ok: true });
    } catch (e) {
      // When SMS is not live yet the server says so; the customer can still continue.
      setPhoneNote({ text: e.message, ok: false });
    } finally { setPhoneBusy(false); }
  };
  const verifyPhoneCode = async (value) => {
    const c = digits(value ?? phoneCode), p = digits(f.phone);
    if (c.length !== 6) return setPhoneNote({ text: "Enter the 6 digit code we sent to your phone.", ok: false });
    setPhoneBusy(true);
    try {
      const res = await api.verifyPhoneOtp(p, c);
      setPhoneToken(res.verification_token || ""); setPhoneVerifiedFor(p);
      setPhoneSent(false); setPhoneNote({ text: "", ok: true });
    } catch (e) {
      setPhoneNote({ text: e.message, ok: false });
    } finally { setPhoneBusy(false); }
  };
  const onPhoneCodeChange = (v) => {
    const c = digits(v).slice(0, 6);
    setPhoneCode(c);
    if (c.length === 6 && !phoneBusy) verifyPhoneCode(c);
  };

  const next = () => {
    const { first_name, last_name, username, phone, password, confirm_password } = f;
    if (!first_name.trim() || !last_name.trim() || !username.trim() || !phone.trim() || !password)
      return Alert.alert("Missing details", "Please fill in every field.");
    if (digits(phone).length < 10) return Alert.alert("Check your phone", "Please enter a valid phone number.");
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password))
      return Alert.alert("Stronger password needed", "Use at least 8 characters, with a capital letter and a number.");
    if (password !== confirm_password) return Alert.alert("Passwords don't match", "Please enter them again.");
    if (!agree) return Alert.alert("One more thing", "Please accept the Terms & Conditions to continue.");
    setStep("pin");
  };
  const WEAK = ["0000","1111","2222","3333","4444","5555","6666","7777","8888","9999","1234","4321"];
  const madePin = (full) => {
    if (WEAK.includes(full)) { setPin(""); return Alert.alert("PIN too easy to guess", "Please avoid repeated or sequential digits like 1111 or 1234."); }
    setPin(full); setStep("confirm");
  };
  const finish = async (fullConfirm) => {
    if (fullConfirm !== pin) { setConfirmPin(""); setPin(""); setStep("pin"); return Alert.alert("PINs don't match", "Let's set your PIN again."); }
    setBusy(true);
    // Part 1: create the account (only once)
    if (!registered) {
      try {
        await register({
        first_name: f.first_name.trim(), last_name: f.last_name.trim(),
        username: f.username.trim(), email: f.email, phone: digits(f.phone),
        password: f.password, confirm_password: f.confirm_password,
        email_verification_token: emailToken,
        phone_verification_token: phoneVerified ? phoneToken : "",
        });                            // -> token stored
        setRegistered(true);
      } catch (e) {
        setBusy(false);
        Alert.alert("Couldn't create account", e.message);
        setStep("form"); setPin(""); setConfirmPin("");
        return;
      }
    }
    // Part 2: set the PIN. If this fails the account already exists, so stay on the PIN step.
    try {
      await createPin(pin, pin);       // -> status becomes authed
    } catch (e) {
      Alert.alert("PIN not saved", e.message + "\nYour account is created - just choose a PIN again.");
      setStep("pin"); setPin(""); setConfirmPin("");
    } finally { setBusy(false); }
  };

  const openTerms = () => Linking.openURL(`${config.WEB_URL}/terms`).catch(() => {});
  const openPrivacy = () => Linking.openURL(`${config.WEB_URL}/privacy`).catch(() => {});

  const pw = f.password;
  const rules = [
    ["8+ characters", pw.length >= 8],
    ["Capital letter", /[A-Z]/.test(pw)],
    ["Number", /[0-9]/.test(pw)],
    ["Passwords match", pw !== "" && pw === f.confirm_password],
  ];

  const Cta = ({ label, onPress, disabled }) => (
    <Pressable onPress={onPress} disabled={disabled || busy}>
      <LinearGradient colors={GRAD} start={{x:0,y:0}} end={{x:1,y:0}} style={[styles.cta, (disabled || busy) && { opacity: 0.6 }]}>
        {busy ? <ActivityIndicator color="#fff" /> : (<>
          <Text style={styles.ctaT}>{label}</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </>)}
      </LinearGradient>
    </Pressable>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex:1, backgroundColor:C.ink }}>
      <AuthWaves />
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false}>

        <View style={styles.hero}>
          <CrystalLogo size={56} />
          <View style={styles.secureChip}>
            <Ionicons name="shield-checkmark" size={13} color={C.mint} />
            <Text style={styles.secureChipT}>Bank grade security</Text>
          </View>
        </View>

        <View style={styles.progress}>
          {STEPS.map((s, i) => (
            <View key={s} style={[styles.pBar, { backgroundColor: i <= stepIndex ? C.e1 : C.line }]} />
          ))}
        </View>

        {step === "email" && (<>
          <Text style={styles.h}>Create your account</Text>
          <Text style={styles.sub}>Start with your email. We'll send you a 6 digit code to confirm it's yours.</Text>
          <Text style={styles.label}>Email address</Text>
          <View style={styles.field}>
            <Ionicons name="mail-outline" size={17} color={C.muted} />
            <TextInput style={styles.fInput} value={f.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="you@email.com" placeholderTextColor={C.muted} onSubmitEditing={sendEmailCode} returnKeyType="next" />
          </View>
          <Cta label="Continue" onPress={sendEmailCode} />
          <Pressable style={styles.linkWrap} onPress={() => navigation.navigate("Login")}>
            <Text style={styles.link}>Already have an account? <Text style={{ color:C.e1 }}>Sign in</Text></Text>
          </Pressable>
        </>)}

        {step === "code" && (<>
          <Text style={styles.h}>Check your email</Text>
          <Text style={styles.sub}>Enter the 6-digit code we sent to{"\n"}<Text style={{ color: C.text, fontWeight: "700" }}>{f.email}</Text></Text>
          <Pressable style={styles.codeBoxes} onPress={() => codeRef.current && codeRef.current.focus()}>
            {[0,1,2,3,4,5].map((i) => (
              <View key={i} style={[styles.codeBox, i === code.length && styles.codeBoxOn]}>
                <Text style={styles.codeBoxT}>{code[i] || ""}</Text>
              </View>
            ))}
          </Pressable>
          <TextInput ref={codeRef} value={code} onChangeText={onCodeChange} keyboardType="number-pad" maxLength={6}
            autoComplete="one-time-code" textContentType="oneTimeCode" style={styles.hiddenInput} autoFocus />
          <Cta label="Verify email" onPress={() => verifyEmailCode()} disabled={code.length !== 6} />
          <View style={styles.codeLinks}>
            <Pressable onPress={() => setStep("email")} hitSlop={8}><Text style={styles.smallLink}>Change email</Text></Pressable>
            <Pressable onPress={sendEmailCode} disabled={resendIn > 0 || busy} hitSlop={8}>
              <Text style={[styles.smallLink, resendIn > 0 && { color: C.muted }]}>{resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}</Text>
            </Pressable>
          </View>
          <Text style={styles.hint}>Can't find it? Check your spam or promotions folder.</Text>
        </>)}

        {step === "form" && (<>
          <Text style={styles.h}>Your details</Text>
          <View style={styles.verifiedChip}>
            <Ionicons name="checkmark-circle" size={15} color={C.mint} />
            <Text style={styles.verifiedChipT} numberOfLines={1}>{f.email} verified</Text>
          </View>

          <View style={styles.row}>
            <View style={{ flex:1 }}><Text style={styles.label}>First name</Text>
              <View style={styles.field}>
                <Ionicons name="person-outline" size={17} color={C.muted} />
                <TextInput style={styles.fInput} value={f.first_name} onChangeText={set("first_name")} placeholder="First name" placeholderTextColor={C.muted} />
              </View>
            </View>
            <View style={{ flex:1 }}><Text style={styles.label}>Last name</Text>
              <View style={styles.field}>
                <TextInput style={styles.fInput} value={f.last_name} onChangeText={set("last_name")} placeholder="Last name" placeholderTextColor={C.muted} />
              </View>
            </View>
          </View>

          <Text style={styles.label}>Username</Text>
          <View style={styles.field}>
            <Ionicons name="at-outline" size={17} color={C.muted} />
            <TextInput style={styles.fInput} value={f.username} onChangeText={set("username")} autoCapitalize="none" placeholder="Choose a username" placeholderTextColor={C.muted} />
          </View>

          {/* Phone + inline verification */}
          <Text style={styles.label}>Phone number</Text>
          <View style={styles.inlineRow}>
            <View style={[styles.field, { flex: 1, marginBottom: 0 }]}>
              <Ionicons name="call-outline" size={17} color={C.muted} />
              <TextInput style={styles.fInput} value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" placeholder="080..." placeholderTextColor={C.muted} />
              {phoneVerified && <Ionicons name="checkmark-circle" size={19} color={C.mint} />}
            </View>
            {!phoneVerified && (
              <Pressable style={[styles.sideBtn, (phoneBusy || phoneResendIn > 0) && { opacity: 0.55 }]} onPress={sendPhoneCode} disabled={phoneBusy || phoneResendIn > 0}>
                {phoneBusy && !phoneSent ? <ActivityIndicator color={C.e1} size="small" /> :
                  <Text style={styles.sideBtnT}>{phoneResendIn > 0 ? `Resend ${phoneResendIn}s` : (phoneSent ? "Resend" : "Send code")}</Text>}
              </Pressable>
            )}
          </View>
          {phoneSent && !phoneVerified && (
            <View style={[styles.inlineRow, { marginTop: 10 }]}>
              <View style={[styles.field, { flex: 1, marginBottom: 0 }]}>
                <Ionicons name="keypad-outline" size={17} color={C.muted} />
                <TextInput style={[styles.fInput, { letterSpacing: 6, fontWeight: "700" }]} value={phoneCode} onChangeText={onPhoneCodeChange}
                  keyboardType="number-pad" maxLength={6} placeholder="6 digit code" placeholderTextColor={C.muted}
                  autoComplete="sms-otp" textContentType="oneTimeCode" />
              </View>
              <Pressable onPress={() => verifyPhoneCode()} disabled={phoneBusy}>
                <LinearGradient colors={GRAD} start={{x:0,y:0}} end={{x:1,y:0}} style={styles.sideBtnSolid}>
                  {phoneBusy ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.sideBtnSolidT}>Verify</Text>}
                </LinearGradient>
              </Pressable>
            </View>
          )}
          {phoneVerified
            ? <Text style={[styles.note, { color: C.mint }]}>Phone number verified</Text>
            : (phoneNote.text ? <Text style={[styles.note, { color: phoneNote.ok ? C.mint : C.muted }]}>{phoneNote.text}</Text> : null)}
          <View style={{ height: 14 }} />

          <Text style={styles.label}>Password</Text>
          <View style={styles.field}>
            <Ionicons name="lock-closed-outline" size={17} color={C.muted} />
            <TextInput style={styles.fInput} value={f.password} onChangeText={set("password")} secureTextEntry={!showPw} placeholder="Create a password" placeholderTextColor={C.muted} />
            <Pressable onPress={() => setShowPw(!showPw)} hitSlop={10}><Ionicons name={showPw ? "eye-off-outline" : "eye-outline"} size={19} color={C.muted} /></Pressable>
          </View>

          <Text style={styles.label}>Confirm password</Text>
          <View style={styles.field}>
            <Ionicons name="lock-closed-outline" size={17} color={C.muted} />
            <TextInput style={styles.fInput} value={f.confirm_password} onChangeText={set("confirm_password")} secureTextEntry={!showCpw} placeholder="Confirm password" placeholderTextColor={C.muted} />
            <Pressable onPress={() => setShowCpw(!showCpw)} hitSlop={10}><Ionicons name={showCpw ? "eye-off-outline" : "eye-outline"} size={19} color={C.muted} /></Pressable>
          </View>
          <View style={styles.rules}>
            {rules.map(([label, ok]) => (
              <View key={label} style={styles.rule}>
                <Ionicons name={ok ? "checkmark-circle" : "ellipse-outline"} size={13} color={ok ? C.mint : C.muted} />
                <Text style={[styles.ruleT, ok && { color: C.text }]}>{label}</Text>
              </View>
            ))}
          </View>

          <Pressable style={styles.terms} onPress={() => setAgree(!agree)}>
            <View style={[styles.check, agree && styles.checkOn]}>
              {agree && <Ionicons name="checkmark" size={14} color="#fff" />}
            </View>
            <Text style={styles.termsT}>
              I agree to Arigo Pay's{" "}
              <Text style={styles.linkInline} onPress={openTerms}>Terms &amp; Conditions</Text>
              {" "}and{" "}
              <Text style={styles.linkInline} onPress={openPrivacy}>Privacy Policy</Text>.
            </Text>
          </Pressable>

          <Cta label="Continue" onPress={next} />

          <View style={styles.disclaimer}>
            <Ionicons name="information-circle-outline" size={15} color={C.muted} style={{ marginTop: 1 }} />
            <Text style={styles.disclaimerT}>
              Arigo Pay is a digital financial services platform. Your details are encrypted and
              used only to operate your account and comply with regulatory (KYC/AML) requirements.
              Never share your password or PIN with anyone. Our team will never ask for them.
            </Text>
          </View>
        </>)}

        {step === "pin" && (<>
          <Text style={styles.h}>Create a 4 digit PIN</Text>
          <Text style={styles.sub}>You'll use this to approve every payment.</Text>
          <PinPad value={pin} setValue={setPin} onComplete={madePin} />
          <View style={styles.pinNote}>
            <Ionicons name="shield-checkmark-outline" size={14} color={C.muted} />
            <Text style={styles.pinNoteT}>Keep your PIN private. It secures all transactions.</Text>
          </View>
        </>)}

        {step === "confirm" && (<>
          <Text style={styles.h}>Confirm your PIN</Text>
          <Text style={styles.sub}>Enter it once more to be sure.</Text>
          <PinPad value={confirmPin} setValue={setConfirmPin} onComplete={finish} />
          {busy && <ActivityIndicator color={C.e1} style={{ marginTop: 16 }} />}
        </>)}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  wrap: { padding: 26, paddingTop: 64, paddingBottom: 320 },
  hero: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 },
  secureChip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(52,229,176,0.10)", borderWidth: 1, borderColor: "rgba(52,229,176,0.25)", paddingVertical: 6, paddingHorizontal: 11, borderRadius: 20 },
  secureChipT: { color: C.mint, fontSize: 11.5, fontWeight: "700" },
  progress: { flexDirection: "row", gap: 7, marginBottom: 22 },
  pBar: { flex: 1, height: 4, borderRadius: 3 },
  h: { color: C.text, fontSize: 25, fontWeight: "800", letterSpacing: -0.3 },
  sub: { color: C.muted, marginTop: 8, marginBottom: 18, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: "row", gap: 12 },
  label: { color: C.muted, fontSize: 12.5, marginBottom: 7, marginTop: 4, fontWeight: "600" },
  field: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 15, marginBottom: 14 },
  fInput: { flex: 1, paddingVertical: 14, color: C.text, fontSize: 15 },
  inlineRow: { flexDirection: "row", alignItems: "stretch", gap: 8 },
  sideBtn: { justifyContent: "center", alignItems: "center", paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: C.e1, backgroundColor: C.ink2, minWidth: 96 },
  sideBtnT: { color: C.e1, fontWeight: "700", fontSize: 13.5 },
  sideBtnSolid: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 20, borderRadius: 14, minWidth: 96 },
  sideBtnSolidT: { color: "#fff", fontWeight: "700", fontSize: 14 },
  note: { fontSize: 12.5, marginTop: 7, lineHeight: 18 },
  verifiedChip: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "rgba(52,229,176,0.10)", borderRadius: 20, paddingVertical: 6, paddingHorizontal: 11, marginTop: 10, marginBottom: 18, maxWidth: "100%" },
  verifiedChipT: { color: C.text, fontSize: 12.5, fontWeight: "600", flexShrink: 1 },
  codeBoxes: { flexDirection: "row", justifyContent: "space-between", gap: 8, marginBottom: 18 },
  codeBox: { flex: 1, height: 58, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.ink2, alignItems: "center", justifyContent: "center" },
  codeBoxOn: { borderColor: C.e1 },
  codeBoxT: { color: C.text, fontSize: 24, fontWeight: "800" },
  hiddenInput: { position: "absolute", opacity: 0, height: 1, width: 1 },
  codeLinks: { flexDirection: "row", justifyContent: "space-between", marginTop: 16 },
  smallLink: { color: C.e1, fontSize: 13.5, fontWeight: "600" },
  hint: { color: C.muted, fontSize: 12, marginTop: 14, textAlign: "center" },
  rules: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: -4, marginBottom: 16 },
  rule: { flexDirection: "row", alignItems: "center", gap: 4 },
  ruleT: { color: C.muted, fontSize: 11.5 },
  terms: { flexDirection: "row", alignItems: "flex-start", gap: 11, marginTop: 4, marginBottom: 18 },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: C.line, alignItems: "center", justifyContent: "center", marginTop: 1 },
  checkOn: { backgroundColor: C.e2, borderColor: C.e2 },
  termsT: { flex: 1, color: C.muted, fontSize: 12.5, lineHeight: 19 },
  linkInline: { color: C.e1, fontWeight: "600" },
  cta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 15, paddingVertical: 16, marginTop: 2, minHeight: 54 },
  ctaT: { color: "#fff", fontSize: 15.5, fontWeight: "700" },
  disclaimer: { flexDirection: "row", gap: 9, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, marginTop: 18 },
  disclaimerT: { flex: 1, color: C.muted, fontSize: 11.5, lineHeight: 17.5 },
  linkWrap: { marginTop: 20, alignItems: "center" },
  link: { color: C.muted, fontSize: 13.5 },
  pinNote: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, marginTop: 18 },
  pinNoteT: { color: C.muted, fontSize: 12 },
});

import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { api } from "../api/client";
import PinPad from "./auth/PinPad";

const STEPS = {
  current: { title: "Enter current PIN", sub: "Confirm it's you" },
  next: { title: "Create new PIN", sub: "Choose a 4 digit PIN" },
  confirm: { title: "Confirm new PIN", sub: "Enter your new PIN again" },
};

export default function ChangePinScreen({ navigation }) {
  const [step, setStep] = useState("current");
  const [pin, setPin] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);

  const onComplete = async (value) => {
    if (step === "current") {
      setCurrent(value); setPin(""); setStep("next"); return;
    }
    if (step === "next") {
      setNext(value); setPin(""); setStep("confirm"); return;
    }
    // confirm
    if (value !== next) {
      Alert.alert("PINs don't match", "Your new PIN entries didn't match. Start again.");
      setPin(""); setNext(""); setStep("next"); return;
    }
    setBusy(true);
    try {
      await api.updatePin(current, next, value);
      Alert.alert("PIN updated", "Your transaction PIN has been changed.", [
        { text: "Done", onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      const locked = /locked/i.test(e.message || "");
      Alert.alert(locked ? "PIN locked" : "Couldn't update", e.message,
        locked ? [{ text: "Cancel", style: "cancel" }, { text: "Reset PIN", onPress: () => navigation.replace("ForgotPin") }] : undefined);
      setPin(""); setCurrent(""); setNext(""); setStep("current");
    } finally { setBusy(false); }
  };

  const meta = STEPS[step];

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
        <Text style={styles.title}>Change PIN</Text>
      </View>

      <View style={{ alignItems: "center", marginTop: 20 }}>
        <View style={styles.iconWrap}><Ionicons name="lock-closed" size={26} color={C.e1} /></View>
        <Text style={styles.h}>{meta.title}</Text>
        <Text style={styles.sub}>{meta.sub}</Text>
      </View>

      {busy ? (
        <ActivityIndicator color={C.e1} style={{ marginTop: 40 }} />
      ) : (
        <PinPad value={pin} setValue={setPin} onComplete={onComplete} />
      )}
      {step === "current" && !busy && (
        <Pressable onPress={() => navigation.replace("ForgotPin")} style={{ alignItems: "center", marginTop: 18 }} hitSlop={8}>
          <Text style={{ color: C.e1, fontWeight: "700", fontSize: 14 }}>Forgot PIN?</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.ink, padding: 20, paddingTop: 56 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "700" },
  iconWrap: { width: 60, height: 60, borderRadius: 20, backgroundColor: C.ink3, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  h: { color: C.text, fontSize: 20, fontWeight: "700" },
  sub: { color: C.muted, fontSize: 13, marginTop: 6 },
});

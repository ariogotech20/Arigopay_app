import React, { useState, useEffect } from "react";
import { Modal, View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { C } from "../theme";
import PinPad from "../screens/auth/PinPad";

// Bottom sheet that collects a 4-digit PIN and calls onSubmit(pin).
export default function PinSheet({ visible, title, subtitle, busy, onSubmit, onClose }) {
  const [pin, setPin] = useState("");
  useEffect(() => { if (!visible) setPin(""); }, [visible]);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={busy ? undefined : onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>{title || "Enter your PIN"}</Text>
        {!!subtitle && <Text style={styles.sub}>{subtitle}</Text>}
        <PinPad value={pin} setValue={setPin} onComplete={(full) => onSubmit(full)} />
        {busy && <ActivityIndicator color={C.e1} style={{ marginTop: 12 }} />}
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: { backgroundColor: C.ink2, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 34 },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.15)", alignSelf: "center", marginBottom: 16 },
  title: { color: C.text, fontSize: 18, fontWeight: "700", textAlign: "center" },
  sub: { color: C.muted, fontSize: 13, textAlign: "center", marginTop: 6 },
});

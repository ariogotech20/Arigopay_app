import React, { useEffect, useState } from "react";
import { Modal, View, Text, Pressable, ActivityIndicator, StyleSheet, Platform, Linking } from "react-native";
import { WebView } from "react-native-webview";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { api } from "../api/client";

/**
 * Live face scan (opens our secure face page in a WebView).
 *   <FaceCheckModal visible purpose="kyc" nin="12345678901" onDone={(r) => ...} onClose={() => ...} />
 *   <FaceCheckModal visible purpose="transfer" amount={250000} onDone={(r) => r.face_token} ... />
 */
export default function FaceCheckModal({ visible, purpose = "kyc", nin = "", amount = 0, onDone, onClose }) {
  const [url, setUrl] = useState(null);
  const [err, setErr] = useState("");
  const [noCamera, setNoCamera] = useState(false);

  useEffect(() => {
    if (!visible) { setUrl(null); setErr(""); setNoCamera(false); return; }
    let live = true;
    (async () => {
      try {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) {
          if (live) { setNoCamera(true); setErr("Allow camera access for Arigo Pay to do the face scan."); }
          return;
        }
      } catch (_) {}
      try {
        const r = await api.faceLink({ purpose, nin, amount: Number(amount) || 0 });
        if (live) setUrl(r.url);
      } catch (e) {
        if (live) setErr(e.message || "Could not open the face scan. Please try again.");
      }
    })();
    return () => { live = false; };
  }, [visible]);

  const onMessage = (ev) => {
    let m = {};
    try { m = JSON.parse(ev.nativeEvent.data); } catch (_) { return; }
    if (m.type !== "face") return;
    if (m.ok) onDone && onDone(m);
    else onClose && onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <View style={styles.bar}>
          <Text style={styles.title}>{purpose === "kyc" ? "Verify your face" : "Confirm it is you"}</Text>
          <Pressable onPress={onClose} hitSlop={12} style={styles.close}>
            <Ionicons name="close" size={22} color={C.text} />
          </Pressable>
        </View>
        {err ? (
          <View style={styles.center}>
            <Ionicons name={noCamera ? "camera-outline" : "alert-circle-outline"} size={42} color={C.muted} />
            <Text style={styles.err}>{err}</Text>
            {noCamera && (
              <Pressable onPress={() => Linking.openSettings()} style={styles.btn}><Text style={styles.btnT}>Open settings</Text></Pressable>
            )}
          </View>
        ) : !url ? (
          <View style={styles.center}><ActivityIndicator color={C.e1} size="large" /></View>
        ) : (
          <WebView
            source={{ uri: url }}
            onMessage={onMessage}
            javaScriptEnabled
            domStorageEnabled
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            mediaCapturePermissionGrantType="grant"
            originWhitelist={["https://*"]}
            startInLoadingState
            renderLoading={() => <View style={styles.center}><ActivityIndicator color={C.e1} size="large" /></View>}
            style={{ flex: 1, backgroundColor: "#F3F6FC" }}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#F3F6FC", paddingTop: Platform.OS === "ios" ? 52 : 18 },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingBottom: 10 },
  title: { color: C.text, fontSize: 17, fontWeight: "800" },
  close: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 14 },
  err: { color: C.text, fontSize: 14.5, textAlign: "center", lineHeight: 21 },
  btn: { backgroundColor: C.e1, borderRadius: 14, paddingVertical: 13, paddingHorizontal: 22 },
  btnT: { color: "#fff", fontWeight: "700", fontSize: 15 },
});

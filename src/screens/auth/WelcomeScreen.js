import React from "react";
import { View, Text, Pressable, StyleSheet, Image, Linking, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C } from "../../theme";
import { useAuth } from "../../context/AuthContext";
import NetworkBackdrop from "../../components/NetworkBackdrop";
import CrystalLogo from "../../components/CrystalLogo";
import config from "../../../config";

export default function WelcomeScreen({ navigation }) {
  const { status, user } = useAuth();
  const returning = status === "locked";
  const first = (user?.full_name || user?.name || "").split(" ")[0];

  const openWeb = () => Linking.openURL(config.WEB_URL).catch(() => Alert.alert("Couldn't open", "Please try again."));
  const primary = returning
    ? { label: "Login", on: () => navigation.navigate("Unlock") }
    : { label: "Get Started", on: () => navigation.navigate("Register") };
  const secondary = returning
    ? { label: "Quick Services", on: () => Alert.alert("Quick Services", "Coming soon.") }
    : { label: "Login", on: () => navigation.navigate("Login") };

  return (
    <NetworkBackdrop>
      <View style={styles.wrap}>
        <View style={styles.top}>
          <CrystalLogo size={76} style={{ marginBottom: 28 }} />
          <Text style={styles.h}>{returning ? `Welcome back${first ? ",\n" + first : ""}` : "Banking\nmade simple"}</Text>
          <Text style={styles.sub}>
            {returning
              ? "Log back in to continue, or use quick services."
              : "Send money, buy airtime & data, pay bills and manage your wallet, all in one Arigo Pay app."}
          </Text>
        </View>

        <View>
          <Pressable onPress={primary.on}>
            <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cta}>
              <Text style={styles.ctaT}>{primary.label}</Text>
            </LinearGradient>
          </Pressable>
          <Pressable onPress={secondary.on} style={styles.outline}>
            <Text style={styles.outlineT}>{secondary.label}</Text>
          </Pressable>

          <View style={styles.footer}>
            <FooterItem icon="globe-outline" label="Internet Banking" onPress={openWeb} />
            <FooterItem icon="chatbubble-ellipses-outline" label="Support" onPress={() => navigation.navigate("Support")} />
            <FooterItem icon="flash-outline" label="Quick Banking" onPress={() => Alert.alert("Quick Banking", "Coming soon.")} />
          </View>
          <Text style={styles.legal}>© {new Date().getFullYear()} Arigo Pay</Text>
        </View>
      </View>
    </NetworkBackdrop>
  );
}

function FooterItem({ icon, label, onPress }) {
  return (
    <Pressable style={styles.fItem} onPress={onPress}>
      <View style={styles.fIcon}><Ionicons name={icon} size={17} color={C.e1} /></View>
      <Text style={styles.fLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 26, paddingTop: 90, paddingBottom: 30, justifyContent: "space-between" },
  top: { alignItems: "flex-start" },
  logoWrap: { width: 72, height: 72, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 28 },
  logo: { width: 46, height: 46 },
  h: { color: C.text, fontSize: 34, fontWeight: "800", lineHeight: 40, letterSpacing: -0.5 },
  sub: { color: C.muted, fontSize: 15, lineHeight: 22, marginTop: 14 },
  cta: { borderRadius: 15, paddingVertical: 17, alignItems: "center" },
  ctaT: { color: "#fff", fontSize: 16, fontWeight: "700" },
  outline: { borderRadius: 15, paddingVertical: 16, alignItems: "center", borderWidth: 1, borderColor: C.line, marginTop: 12, backgroundColor: "rgba(12,20,40,0.5)" },
  outlineT: { color: C.text, fontSize: 15.5, fontWeight: "600" },
  footer: { flexDirection: "row", justifyContent: "space-around", marginTop: 28 },
  fItem: { alignItems: "center", gap: 7 },
  fIcon: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.line, backgroundColor: "rgba(12,20,40,0.6)", alignItems: "center", justifyContent: "center" },
  fLabel: { color: C.muted, fontSize: 11.5 },
  legal: { color: C.muted, fontSize: 11, textAlign: "center", marginTop: 22 },
});

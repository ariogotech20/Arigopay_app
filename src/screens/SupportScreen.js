import React from "react";
import { View, Text, ScrollView, StyleSheet, Linking, Alert, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { GRAD, C } from "../theme";
import ListRow from "../components/ListRow";
import config from "../../config";

export default function SupportScreen({ navigation }) {
  const open = (url) => Linking.openURL(url).catch(() => Alert.alert("Couldn't open", "No app available for this action."));
  const phone = config.SUPPORT_PHONE || "";
  const email = config.SUPPORT_EMAIL || "";
  const waNumber = phone.replace(/[^0-9]/g, "");

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 30 }}>
        <View style={styles.head}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
          <Text style={styles.title}>Support</Text>
        </View>

        <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <Ionicons name="chatbubbles" size={24} color="#fff" />
          <Text style={styles.heroT}>We're here to help</Text>
          <Text style={styles.heroS}>Reach the Arigo Pay team any time. We usually reply within a few hours.</Text>
        </LinearGradient>

        <Text style={styles.section}>Get in touch</Text>
        <View style={styles.group}>
          {!!waNumber && <ListRow icon="logo-whatsapp" title="Chat on WhatsApp" subtitle="Fastest way to reach us" onPress={() => open(`https://wa.me/${waNumber}`)} />}
          {!!phone && <ListRow icon="call" title="Call us" subtitle={phone} onPress={() => open(`tel:${phone}`)} />}
          {!!email && <ListRow icon="mail" title="Email us" subtitle={email} onPress={() => open(`mailto:${email}`)} last />}
        </View>

        <Text style={styles.section}>Help</Text>
        <View style={styles.group}>
          <ListRow icon="help-circle" title="FAQ" subtitle="Answers to common questions" onPress={() => open(config.WEB_URL + "/faq")} />
          <ListRow icon="document-text" title="Terms & Privacy" subtitle="How we protect your data" last onPress={() => open(config.WEB_URL + "/terms")} />
        </View>

        <Text style={styles.note}>Arigo Pay • v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 18 },
  back: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.ink2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  title: { color: C.text, fontSize: 20, fontWeight: "700" },
  hero: { borderRadius: 20, padding: 20, gap: 6 },
  heroT: { color: "#fff", fontSize: 17, fontWeight: "800", marginTop: 4 },
  heroS: { color: "rgba(255,255,255,0.88)", fontSize: 12.5, lineHeight: 18 },
  section: { color: C.muted, fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 22, marginBottom: 10 },
  group: { backgroundColor: C.ink2, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  note: { color: C.muted, fontSize: 11.5, textAlign: "center", marginTop: 22 },
});

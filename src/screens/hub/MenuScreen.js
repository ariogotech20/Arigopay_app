import React from "react";
import { View, Text, ScrollView, StyleSheet, Alert } from "react-native";
import { C } from "../../theme";
import { useAuth } from "../../context/AuthContext";
import ListRow from "../../components/ListRow";

// Opens the dollar card screen whatever name App.js gives it ("DollarCard" now, "Cards" in older builds).
function openDollar(navigation) {
  const parent = navigation.getParent ? navigation.getParent() : null;
  const names = (parent && parent.getState && parent.getState().routeNames) || [];
  if (names.includes("DollarCard")) (parent || navigation).navigate("DollarCard");
  else if (parent && names.includes("Cards")) parent.navigate("Cards");
  else navigation.navigate("DollarCard");
}

export default function MenuScreen({ navigation }) {
  const { logout } = useAuth();
  const confirmLogout = () => Alert.alert("Log out", "Are you sure you want to log out?", [
    { text: "Cancel", style: "cancel" },
    { text: "Log out", style: "destructive", onPress: logout },
  ]);

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 30 }}>
        <Text style={styles.title}>Menu</Text>
        <Text style={styles.sub}>Do more on Arigo Pay</Text>

        <Text style={styles.section}>Money</Text>
        <View style={styles.group}>
          <ListRow icon="card" title="Dollar Card" subtitle="Create & manage virtual dollar cards" onPress={() => openDollar(navigation)} />
          <ListRow icon="card-outline" title="Naira Card" subtitle="Virtual and physical Verve cards" onPress={() => navigation.navigate("NairaCard")} />
          <ListRow icon="swap-horizontal" title="Transaction History" subtitle="All your transactions" onPress={() => navigation.navigate("History")} />
          <ListRow icon="document-text" title="Account Statement" subtitle="Download or email a statement" onPress={() => navigation.navigate("Statement")} />
          <ListRow icon="people" title="Beneficiaries" subtitle="Your saved transfer recipients" last onPress={() => navigation.navigate("Send")} />
        </View>

        <Text style={styles.section}>Account</Text>
        <View style={styles.group}>
          <ListRow icon="shield-checkmark" title="Verification (Tier 2)" subtitle="Unlock bank transfers & cards" onPress={() => navigation.navigate("Kyc")} />
          <ListRow icon="person-circle" title="Profile" subtitle="Your details & security" onPress={() => navigation.navigate("Profile")} />
          <ListRow icon="key" title="Change PIN" subtitle="Update your transaction PIN" onPress={() => navigation.navigate("ChangePin")} />
          <ListRow icon="help-buoy" title="Contact us" subtitle="FAQ & support" last onPress={() => navigation.navigate("Support")} />
        </View>

        <Text style={styles.section}>Session</Text>
        <View style={styles.group}>
          <ListRow icon="log-out" title="Logout" subtitle="Sign out of your account" danger last right={null} onPress={confirmLogout} />
        </View>

        <Text style={styles.version}>Arigo Pay • v1.0.0</Text>
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  title: { color: C.text, fontSize: 24, fontWeight: "800" },
  sub: { color: C.muted, fontSize: 13, marginTop: 4 },
  section: { color: C.muted, fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 22, marginBottom: 10 },
  group: { backgroundColor: C.ink2, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  version: { color: C.muted, fontSize: 11.5, textAlign: "center", marginTop: 22 },
});

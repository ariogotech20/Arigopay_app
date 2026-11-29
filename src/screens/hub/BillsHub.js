import React from "react";
import { View, Text, ScrollView, StyleSheet, Alert } from "react-native";
import { C } from "../../theme";
import ListRow from "../../components/ListRow";

export default function BillsHub({ navigation }) {
  const soon = (label) => Alert.alert(label, "This bill category arrives in an upcoming update. 🙂");
  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 30 }}>
        <Text style={styles.title}>Pay Bills</Text>
        <Text style={styles.sub}>Choose a category to pay</Text>

        <View style={styles.group}>
          <ListRow icon="phone-portrait" title="Airtime" subtitle="Top up any phone number"
            onPress={() => navigation.navigate("Airtime")} />
          <ListRow icon="wifi" title="Data" subtitle="Buy data bundles"
            onPress={() => navigation.navigate("Data")} />
          <ListRow icon="flash" title="Electricity" subtitle="Prepaid & postpaid meters"
            onPress={() => soon("Electricity")} />
          <ListRow icon="tv" title="Cable TV" subtitle="DStv, GOtv, Startimes"
            onPress={() => soon("Cable TV")} />
          <ListRow icon="football" title="Betting" subtitle="Fund your betting wallet" last
            onPress={() => soon("Betting")} />
        </View>
        <Text style={styles.note}>More bill categories are on the way.</Text>
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  title: { color: C.text, fontSize: 24, fontWeight: "800" },
  sub: { color: C.muted, fontSize: 13, marginTop: 4, marginBottom: 18 },
  group: { backgroundColor: C.ink2, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  note: { color: C.muted, fontSize: 12, textAlign: "center", marginTop: 18 },
});

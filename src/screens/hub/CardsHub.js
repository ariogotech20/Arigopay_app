import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { C } from "../../theme";
import ListRow from "../../components/ListRow";

// Cards tab: pick Dollar card or Naira card.
// Opens the dollar card screen whatever name App.js gives it ("DollarCard" now, "Cards" in older builds).
function openDollar(navigation) {
  const parent = navigation.getParent ? navigation.getParent() : null;
  const names = (parent && parent.getState && parent.getState().routeNames) || [];
  if (names.includes("DollarCard")) (parent || navigation).navigate("DollarCard");
  else if (parent && names.includes("Cards")) parent.navigate("Cards");
  else navigation.navigate("DollarCard");
}

export default function CardsHub({ navigation }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 30 }}>
        <Text style={styles.title}>Cards</Text>
        <Text style={styles.sub}>Choose a card</Text>
        <View style={styles.group}>
          <ListRow icon="card" title="Dollar Card" subtitle="Create & manage virtual dollar cards" onPress={() => openDollar(navigation)} />
          <ListRow icon="card-outline" title="Naira Card" subtitle="Virtual and physical Verve cards" last onPress={() => navigation.navigate("NairaCard")} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: C.text, fontSize: 24, fontWeight: "800" },
  sub: { color: C.muted, fontSize: 13, marginTop: 4, marginBottom: 18 },
  group: { backgroundColor: C.ink2, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
});

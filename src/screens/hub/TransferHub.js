import React, { useState, useCallback } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { C } from "../../theme";
import { api } from "../../api/client";
import ListRow from "../../components/ListRow";
import BeneficiarySheet, { initials } from "../../components/BeneficiarySheet";

export default function TransferHub({ navigation }) {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [seeAll, setSeeAll] = useState(false);

  const load = useCallback(async () => {
    try { const r = await api.beneficiaries(); setBeneficiaries(r.beneficiaries || []); } catch (e) {}
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openBeneficiary = (b) => {
    setSeeAll(false);
    const target = b.account_number_or_phone || b.account_number || b.phone || "";
    if (b.bank_code) {
      navigation.navigate("BankTransfer", { prefill: { account: String(target), bank: { name: b.bank_name || "Bank", code: b.bank_code }, name: b.name || b.beneficiary_name } });
    } else {
      navigation.navigate("Send", { prefill: { recipient: String(target) } });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 30 }}>
        <Text style={styles.title}>Transfer Money</Text>
        <Text style={styles.sub}>Choose where you want to transfer money</Text>

        {beneficiaries.length > 0 && (
          <>
            <View style={styles.benHead}>
              <Text style={styles.section}>Saved Beneficiaries</Text>
              <Pressable onPress={() => setSeeAll(true)}><Text style={styles.seeAll}>See All</Text></Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingVertical: 4 }}>
              {beneficiaries.slice(0, 12).map((b, i) => (
                <Pressable key={b.id || i} style={styles.chip} onPress={() => openBeneficiary(b)}>
                  <View style={styles.avatar}><Text style={styles.avatarT}>{initials(b.name || b.beneficiary_name)}</Text></View>
                  <Text style={styles.chipName} numberOfLines={1}>{(b.name || b.beneficiary_name || "N/A").split(" ")[0]}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}

        <Text style={[styles.section, { marginTop: 22 }]}>New Transfer</Text>
        <View style={styles.group}>
          <ListRow icon="people" title="To Arigo user" subtitle="Send money to another Arigo wallet"
            onPress={() => navigation.navigate("Send")} />
          <ListRow icon="business" title="Transfer to Other Bank Accounts" subtitle="Send money to any bank account" last
            onPress={() => navigation.navigate("BankTransfer")} />
        </View>
      </ScrollView>

      <BeneficiarySheet visible={seeAll} beneficiaries={beneficiaries} onClose={() => setSeeAll(false)} onSelect={openBeneficiary} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: C.text, fontSize: 22, fontWeight: "800" },
  sub: { color: C.muted, fontSize: 13, marginTop: 4 },
  benHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 20 },
  section: { color: C.text, fontSize: 14, fontWeight: "700" },
  seeAll: { color: C.e1, fontSize: 13, fontWeight: "600" },
  chip: { alignItems: "center", width: 62, gap: 6 },
  avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: C.e2, alignItems: "center", justifyContent: "center" },
  avatarT: { color: "#fff", fontWeight: "800", fontSize: 17 },
  chipName: { color: C.muted, fontSize: 11.5, textAlign: "center" },
  group: { backgroundColor: C.ink2, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, marginTop: 12 },
});

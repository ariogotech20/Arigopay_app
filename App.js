import "react-native-gesture-handler";
import React, { useState, useEffect } from "react";
import { View } from "react-native";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { registerForPush } from "./src/push";
import SplashScreen from "./src/screens/SplashScreen";
import TransferHub from "./src/screens/hub/TransferHub";
import BillsHub from "./src/screens/hub/BillsHub";
import LoginScreen from "./src/screens/auth/LoginScreen";
import RegisterScreen from "./src/screens/auth/RegisterScreen";
import UnlockScreen from "./src/screens/auth/UnlockScreen";
import SupportScreen from "./src/screens/SupportScreen";
import Tabs from "./src/navigation/Tabs";
import AirtimeScreen from "./src/screens/services/AirtimeScreen";
import DataScreen from "./src/screens/services/DataScreen";
import FundScreen from "./src/screens/services/FundScreen";
import SendScreen from "./src/screens/services/SendScreen";
import HistoryScreen from "./src/screens/HistoryScreen";
import TransactionDetailScreen from "./src/screens/TransactionDetailScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import EditProfileScreen from "./src/screens/EditProfileScreen";
import ChangePinScreen from "./src/screens/ChangePinScreen";
import StatementScreen from "./src/screens/StatementScreen";
import KycScreen from "./src/screens/KycScreen";
import BankTransferScreen from "./src/screens/services/BankTransferScreen";
import ConfirmTransferScreen from "./src/screens/services/ConfirmTransferScreen";
import TransferSuccessScreen from "./src/screens/services/TransferSuccessScreen";
import CardsScreen from "./src/screens/CardsScreen";
import NairaCardScreen from "./src/screens/NairaCardScreen";
import NotificationsScreen from "./src/screens/NotificationsScreen";
import CloseAccountScreen from "./src/screens/CloseAccountScreen";
import ForgotPinScreen from "./src/screens/ForgotPinScreen";
import BirthdayScreen from "./src/screens/BirthdayScreen";
import LoginActivityScreen from "./src/screens/LoginActivityScreen";
import LimitsScreen from "./src/screens/LimitsScreen";
import ScheduledScreen from "./src/screens/ScheduledScreen";

const Stack = createNativeStackNavigator();
export const navigationRef = createNavigationContainerRef();

function Router() {
  const { booting, status } = useAuth();
  // Show the branded loading screen for a minimum time (snappy — well under 20s),
  // even when boot finishes instantly, so the intro animation is seen.
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setIntroDone(true), 2800);
    return () => clearTimeout(t);
  }, []);
  // Register this device for push notifications once the user is signed in.
  useEffect(() => { if (status === "authed") registerForPush(); }, [status]);

  // Tapping a phone notification should open the in-app feed (or the exact
  // transaction if the push carries a reference). Works both when the app is
  // already running AND when the tap cold-starts it.
  useEffect(() => {
    const routeFor = (response) => {
      const data = response?.notification?.request?.content?.data || {};
      if (data.reference) return ["TxnDetail", { reference: String(data.reference) }];
      return ["Notifications", undefined];
    };
    const go = ([name, params], attempt = 0) => {
      if (navigationRef.isReady()) { navigationRef.navigate(name, params); }
      else if (attempt < 20) { setTimeout(() => go([name, params], attempt + 1), 250); }
    };
    // Warm taps (app already open).
    const sub = Notifications.addNotificationResponseReceivedListener((r) => go(routeFor(r)));
    // Cold-start tap (app was killed when the notification was tapped).
    Notifications.getLastNotificationResponseAsync()
      .then((r) => { if (r) go(routeFor(r)); })
      .catch(() => {});
    return () => sub.remove();
  }, []);
  if (booting || !introDone) return <SplashScreen />;
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: "fade", contentStyle: { backgroundColor: "#F3F6FC" } }}>
      {status === "authed" ? (
        <>
          <Stack.Screen name="Tabs" component={Tabs} />
          <Stack.Screen name="Airtime" component={AirtimeScreen} />
          <Stack.Screen name="Data" component={DataScreen} />
          <Stack.Screen name="Fund" component={FundScreen} />
          <Stack.Screen name="Send" component={SendScreen} />
          <Stack.Screen name="History" component={HistoryScreen} />
          <Stack.Screen name="TxnDetail" component={TransactionDetailScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          <Stack.Screen name="ChangePin" component={ChangePinScreen} />
          <Stack.Screen name="Statement" component={StatementScreen} />
          <Stack.Screen name="Kyc" component={KycScreen} />
          <Stack.Screen name="BankTransfer" component={BankTransferScreen} />
          <Stack.Screen name="ConfirmTransfer" component={ConfirmTransferScreen} />
          <Stack.Screen name="TransferSuccess" component={TransferSuccessScreen} />
          <Stack.Screen name="Support" component={SupportScreen} />
          <Stack.Screen name="DollarCard" component={CardsScreen} />
          <Stack.Screen name="NairaCard" component={NairaCardScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="CloseAccount" component={CloseAccountScreen} />
          <Stack.Screen name="ForgotPin" component={ForgotPinScreen} />
          <Stack.Screen name="Birthday" component={BirthdayScreen} />
          <Stack.Screen name="LoginActivity" component={LoginActivityScreen} />
          <Stack.Screen name="Limits" component={LimitsScreen} />
          <Stack.Screen name="Scheduled" component={ScheduledScreen} />
          <Stack.Screen name="Transfer" component={TransferHub} />
          <Stack.Screen name="Bills" component={BillsHub} />
        </>
      ) : status === "locked" ? (
        <>
          <Stack.Screen name="Unlock" component={UnlockScreen} />
          <Stack.Screen name="Support" component={SupportScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="Support" component={SupportScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
function ActivityWrapper({ children }) {
  const { resetIdle } = useAuth();
  return (
    <View style={{ flex: 1 }} onStartShouldSetResponderCapture={() => { resetIdle && resetIdle(); return false; }}>
      {children}
    </View>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer ref={navigationRef}>
        <StatusBar style="dark" />
        <ActivityWrapper>
          <Router />
        </ActivityWrapper>
      </NavigationContainer>
    </AuthProvider>
  );
}

import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import HomeScreen from "../screens/HomeScreen";
import ServicesHub from "../screens/hub/ServicesHub";
import CardsHub from "../screens/hub/CardsHub";
import RewardsScreen from "../screens/RewardsScreen";
import MenuScreen from "../screens/hub/MenuScreen";

const Tab = createBottomTabNavigator();

// focused / unfocused icon per tab (some Ionicons have no "-outline" variant).
const ICONS = {
  Home:     ["home", "home-outline"],
  Payments: ["swap-horizontal", "swap-horizontal"],
  Cards:    ["card", "card-outline"],
  Rewards:  ["gift", "gift-outline"],
  More:     ["grid", "grid-outline"],
};

export default function Tabs() {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8); // sit above the phone's nav/gesture bar
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: C.e1,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: {
          backgroundColor: C.ink2,
          borderTopColor: C.line,
          borderTopWidth: 1,
          height: 58 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 8,
          shadowColor: "#0B2550",
          shadowOpacity: 0.06,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -4 },
          elevation: 12,
        },
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: "600" },
        tabBarIcon: ({ color, focused }) => (
          <Ionicons name={focused ? ICONS[route.name][0] : ICONS[route.name][1]} size={22} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Payments" component={ServicesHub} />
      <Tab.Screen name="Cards" component={CardsHub} />
      <Tab.Screen name="Rewards" component={RewardsScreen} />
      <Tab.Screen name="More" component={MenuScreen} />
    </Tab.Navigator>
  );
}

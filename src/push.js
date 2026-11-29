import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { api } from "./api/client";

// Show notifications while the app is in the foreground too. Include both the
// legacy key (shouldShowAlert) and the SDK 51+ keys (shouldShowBanner/List) so
// foreground alerts render regardless of the installed expo-notifications build.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Ask permission, get this device's Expo push token, and register it with the
// backend. Safe to call on every login — the backend upserts by token.
export async function registerForPush() {
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== "granted") {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== "granted") return null;

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Transactions",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
      });
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ||
      Constants?.easConfig?.projectId;

    const tokenResp = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    const token = tokenResp?.data;
    if (!token) return null;

    try { await api.registerPushToken(token, Platform.OS); } catch (_) {}
    return token;
  } catch (_) {
    // Never let push setup break the app (e.g. Expo Go without push support).
    return null;
  }
}

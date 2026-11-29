import * as Location from "expo-location";
import * as SecureStore from "expo-secure-store";
import { Alert } from "react-native";

const ASKED_KEY = "arigo_location_asked";

/**
 * Ask once (with a short explanation first) for "while using the app" location.
 * Used to show where each sign in happened and to protect the account.
 * Never blocks sign in if the user says no.
 */
export async function askLocationOnce() {
  try {
    const cur = await Location.getForegroundPermissionsAsync();
    if (cur.status !== "undetermined") return cur.status === "granted";
    const asked = await SecureStore.getItemAsync(ASKED_KEY);
    if (asked) return false;
    await SecureStore.setItemAsync(ASKED_KEY, "1");

    const go = await new Promise((resolve) =>
      Alert.alert(
        "Protect your account",
        "Arigo Pay can use your location when you sign in, so we can show you where each sign in happened and warn you about sign ins you don't recognise. We only check it while you're using the app.",
        [
          { text: "Not now", style: "cancel", onPress: () => resolve(false) },
          { text: "Continue", onPress: () => resolve(true) },
        ]
      )
    );
    if (!go) return false;
    const r = await Location.requestForegroundPermissionsAsync();
    return r.status === "granted";
  } catch (e) {
    return false;
  }
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((res) => setTimeout(() => res(null), ms))]);

/** Current location for a sign in, or null (no permission, off, or too slow). Max ~4s. */
export async function getLoginLocation() {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm.status !== "granted") return null;
    let pos = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000, requiredAccuracy: 2000 });
    if (!pos) {
      pos = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 4000);
    }
    if (!pos || !pos.coords) return null;
    const { latitude, longitude, accuracy } = pos.coords;
    let place = null;
    try {
      const r = await withTimeout(Location.reverseGeocodeAsync({ latitude, longitude }), 2500);
      place = r && r[0] ? r[0] : null;
    } catch (_) {}
    return {
      lat: Number(latitude.toFixed(5)),
      lng: Number(longitude.toFixed(5)),
      accuracy: accuracy ? Math.round(accuracy) : null,
      city: place ? (place.city || place.subregion || place.district || "") : "",
      region: place ? (place.region || "") : "",
      country: place ? (place.country || "") : "",
    };
  } catch (e) {
    return null;
  }
}

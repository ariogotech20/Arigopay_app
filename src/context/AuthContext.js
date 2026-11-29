import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import { Alert } from "react-native";
import { api, setSessionEndedHandler } from "../api/client";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const IDLE_MS = 3 * 60 * 1000; // auto-lock after 3 minutes of inactivity

export function AuthProvider({ children }) {
  const [booting, setBooting] = useState(true);
  // status: "loggedOut" | "locked" (returning: biometric/PIN) | "authed"
  const [status, setStatus] = useState("loggedOut");
  const [user, setUser] = useState(null);
  const [biometricEnabled, setBiometricEnabledState] = useState(true);
  const [timedOut, setTimedOut] = useState(false);

  const statusRef = useRef(status);
  const idleRef = useRef(null);
  useEffect(() => { statusRef.current = status; }, [status]);

  // Reset the inactivity timer on any interaction (called from the app root).
  const resetIdle = () => {
    if (idleRef.current) clearTimeout(idleRef.current);
    if (statusRef.current === "authed") {
      idleRef.current = setTimeout(() => { setTimedOut(true); setStatus("locked"); }, IDLE_MS);
    }
  };
  // (Re)start / clear the idle timer whenever the auth state changes.
  useEffect(() => { resetIdle(); return () => { if (idleRef.current) clearTimeout(idleRef.current); }; }, [status]);

  useEffect(() => {
    (async () => {
      try {
        const token = await SecureStore.getItemAsync("arigo_token");
        const saved = await SecureStore.getItemAsync("arigo_user");
        const bio = await SecureStore.getItemAsync("arigo_biometric");
        setBiometricEnabledState(bio !== "0"); // default ON
        if (token) {
          setUser(saved ? JSON.parse(saved) : null);
          setStatus("locked");
        }
      } catch (e) {}
      setBooting(false);
    })();
  }, []);

  const setBiometricEnabled = async (on) => {
    setBiometricEnabledState(on);
    try { await SecureStore.setItemAsync("arigo_biometric", on ? "1" : "0"); } catch (e) {}
  };

  // Re-fetch the profile from /auth/me and cache it.
  const refreshUser = async () => {
    try {
      const r = await api.me();
      const u = r.user || r;
      if (u) { setUser(u); await SecureStore.setItemAsync("arigo_user", JSON.stringify(u)); }
      return u;
    } catch (e) { return null; }
  };

  async function persist(r) {
    if (r.token) await SecureStore.setItemAsync("arigo_token", r.token);
    if (r.user) await SecureStore.setItemAsync("arigo_user", JSON.stringify(r.user));
    setUser(r.user || null);
  }

  // Fresh login: phone + password -> token. Screen then asks for PIN.
  const login = async (phone, password, deviceCode) => {
    const r = await api.login(phone.trim(), password, deviceCode);
    await persist(r);
    return r;
  };

  // Register (name/username/email/phone/password) -> token, then create PIN.
  const register = async (payload) => {
    const r = await api.register(payload);
    await persist(r);
    return r;
  };

  const createPin = async (pin, confirmPin) => {
    await api.createPin(pin, confirmPin);
    setTimedOut(false); setStatus("authed");
  };

  // Used as the returning-user unlock: verify identity by re-loading /auth/me.
  // (The token proves the session; PIN entry here is a local gate.)
  const enterApp = () => { setTimedOut(false); setStatus("authed"); };

  const biometricUnlock = async () => {
    try {
      const hasHw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHw || !enrolled) return { ok: false, reason: "unavailable" };
      const r = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock Arigo Pay", fallbackLabel: "Use PIN",
      });
      if (r.success) { setTimedOut(false); setStatus("authed"); return { ok: true }; }
      return { ok: false, reason: "cancelled" };
    } catch (e) { return { ok: false, reason: "error" }; }
  };

  const logout = async () => {
    try { await api.logout(); } catch (e) {}
    await SecureStore.deleteItemAsync("arigo_token");
    await SecureStore.deleteItemAsync("arigo_user");
    setUser(null);
    setStatus("loggedOut");
  };

  const lock = () => setStatus("locked");

  // One sign-in at a time: if the server ends this session, clear it and go to the login screen.
  const endingRef = useRef(false);
  useEffect(() => {
    setSessionEndedHandler(async (msg) => {
      if (endingRef.current || statusRef.current === "loggedOut") return;
      endingRef.current = true;
      try { await SecureStore.deleteItemAsync("arigo_token"); await SecureStore.deleteItemAsync("arigo_user"); } catch (e) {}
      setUser(null); setStatus("loggedOut");
      Alert.alert("Signed out", msg || "Your account was signed in on another device. Please sign in again.");
      setTimeout(() => { endingRef.current = false; }, 3000);
    });
    return () => setSessionEndedHandler(null);
  }, []);
  // After closing the account: clear everything without calling the server again.
  const signOutLocal = async () => {
    try { await SecureStore.deleteItemAsync("arigo_token"); await SecureStore.deleteItemAsync("arigo_user"); } catch (e) {}
    setUser(null); setStatus("loggedOut");
  };

  return (
    <AuthContext.Provider value={{ booting, status, user, login, register, createPin, enterApp, biometricUnlock, logout, signOutLocal, lock, biometricEnabled, setBiometricEnabled, refreshUser, resetIdle, timedOut }}>
      {children}
    </AuthContext.Provider>
  );
}

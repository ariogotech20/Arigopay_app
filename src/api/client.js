import * as SecureStore from "expo-secure-store";
import { getLoginLocation } from "../utils/location";
import { Platform } from "react-native";
import Constants from "expo-constants";
import config from "../../config";

// A random ID that stays on this phone. The server uses it to recognise a phone it has
// seen before (new phones need an email code at sign-in).
let deviceIdCache = null;
async function deviceId() {
  if (deviceIdCache) return deviceIdCache;
  try { deviceIdCache = await SecureStore.getItemAsync("arigo_device_id"); } catch (_) {}
  if (!deviceIdCache) {
    const hex = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0");
    deviceIdCache = "ad-" + Date.now().toString(16) + "-" + hex() + hex() + hex() + hex() + hex() + hex();
    try { await SecureStore.setItemAsync("arigo_device_id", deviceIdCache); } catch (_) {}
  }
  return deviceIdCache;
}
const APP_VERSION = (Constants.expoConfig && Constants.expoConfig.version) || "1.0";
const DEVICE_NAME = Platform.OS === "ios" ? "iPhone" : ((Platform.constants && (Platform.constants.Model || Platform.constants.Brand)) || "Android phone");

// Called when the server says this phone's session has ended (e.g. signed in on another device).
let onSessionEnded = null;
export function setSessionEndedHandler(fn) { onSessionEnded = fn; }

async function request(path, { method = "GET", body, auth = true } = {}) {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const headers = {
    ...(isForm ? {} : { "Content-Type": "application/json" }),
    "Accept": "application/json",
    // Clear name tag so the hosting firewall recognises the app
    "User-Agent": `ArigoPay/${APP_VERSION} (${Platform.OS === "ios" ? "iOS" : "Android"})`,
    "X-Device-Id": await deviceId(),
    "X-Device-Name": String(DEVICE_NAME).slice(0, 60),
    "X-Platform": Platform.OS,
  };
  if (auth) {
    const token = await SecureStore.getItemAsync("arigo_token");
    if (token) headers.Authorization = "Bearer " + token;
  }
  let res;
  try {
    res = await fetch(config.API_BASE + path, {
      method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch (e) {
    throw new Error("Network error. Please check your connection and try again.");
  }
  let data = {};
  try { data = await res.json(); } catch (e) { /* non-JSON */ }
  if (res.status === 401 && auth && onSessionEnded) {
    onSessionEnded(data.message);
    throw new Error(data.message || "Your session has ended. Please sign in again.");
  }
  if (!res.ok || data.status === false) {
    // Laravel-style validation errors come back as { errors: { field: [msg] } }
    let msg = data.message;
    if (data.errors && typeof data.errors === "object") {
      const first = Object.values(data.errors)[0];
      msg = Array.isArray(first) ? first[0] : String(first);
    }
    const err = new Error(cleanError(msg) || "Something went wrong. Please try again.");
    err.data = data;   // e.g. data.device_verification_required
    throw err;
  }
  return data;
}

// Never surface payment-gateway names or raw provider payloads to the customer.
// Map gateway/technical failures to a calm, reassuring message; pass our own
// clear messages (e.g. "Insufficient balance", "Invalid PIN") straight through.
function cleanError(msg) {
  const s = String(msg || "").trim();
  const low = s.toLowerCase();
  if (/paystack|flutterwave|monnify|paymentpoint|payload|gateway|http\s*\d{3}|fulfil this request|merchant/.test(low)) {
    return "We couldn't complete this transaction right now. Your money is safe in your wallet. Please try again shortly.";
  }
  return s;
}

export const api = {
  // login accepts phone (backend maps phone/email/username -> account)
  login: async (login, password, deviceCode) => {
    const geo = await getLoginLocation();   // null if location is off or not allowed
    const body = { login, password };
    if (deviceCode) body.device_code = deviceCode;
    if (geo) body.geo = geo;
    return request("/auth/login", { method: "POST", auth: false, body });
  },
  loginActivity: () => request("/account/login-activity"),
  limits: () => request("/account/limits"),
  setLimit: (limit, pin, code) => request("/account/limits", { method: "POST", body: code ? { limit, pin, code } : { limit, pin } }),
  scheduled: () => request("/scheduled"),
  createScheduled: (body) => request("/scheduled", { method: "POST", body }),
  scheduledAction: (id, action) => request("/scheduled/action", { method: "POST", body: { id, action } }),
  forgotPinSend: () => request("/auth/pin/forgot/send", { method: "POST" }),
  forgotPinReset: (password, code, newPin, confirmPin) =>
    request("/auth/pin/forgot/reset", { method: "POST", body: { password, code, new_pin: newPin, confirm_pin: confirmPin } }),
  getAlerts: () => request("/account/alerts"),
  setBirthday: (dob) => request("/account/birthday", { method: "POST", body: { date_of_birth: dob } }),
  setCreditAlerts: (on) => request("/account/alerts", { method: "POST", body: { credit_alerts: on } }),
  register: (payload) =>
    request("/auth/register", { method: "POST", auth: false, body: payload }),
  // Registration checks: each "verify" returns a short-lived verification_token
  sendEmailOtp: (email) =>
    request("/auth/email-otp/send", { method: "POST", auth: false, body: { email } }),
  verifyEmailOtp: (email, code) =>
    request("/auth/email-otp/verify", { method: "POST", auth: false, body: { email, code } }),
  sendPhoneOtp: (phone) =>
    request("/auth/phone-otp/send", { method: "POST", auth: false, body: { phone } }),
  verifyPhoneOtp: (phone, code) =>
    request("/auth/phone-otp/verify", { method: "POST", auth: false, body: { phone, code } }),
  me: () => request("/auth/me"),
  // Update editable profile fields (address only — name/phone/email are locked).
  updateProfile: (body) => request("/profile/update", { method: "POST", body }),
  // Dedicated/virtual bank account for funding by transfer. Returns
  // { account: { bank_name, account_number, account_name }, accounts: [...] }.
  virtualAccount: () => request("/wallet/virtual-account"),
  // Generate the dedicated account (Tier 2 only; idempotent server-side).
  generateVirtualAccount: () => request("/wallet/generate-account", { method: "POST" }),
  // Reconcile deposits made to the dedicated account (webhook fallback).
  syncDeposits: () => request("/wallet/sync-paymentpoint", { method: "POST" }),
  // Per-network success rate (last 24h) for the "network strength" indicator.
  networkStatus: () => request("/services/network-status"),
  // Bank-transfer success rate (last 24h), overall + per bank.
  bankStatus: () => request("/transfer/bank-status"),
  // In-app notification feed (bell). Returns { notifications:[...], unread }.
  notifications: () => request("/notifications"),
  // Mark one (by id) or all (no id) notifications as read.
  markNotificationsRead: (id) => request("/notifications/read", { method: "POST", body: id ? { id } : {} }),
  balance: () => request("/wallet/balance"),
  transactions: () => request("/transactions"),
  transaction: (reference) => request("/transactions/" + encodeURIComponent(reference)),
  networks: () => request("/services/networks"),
  dataPlans: () => request("/services/data-plans"),
  buyAirtime: (body) => request("/services/airtime", { method: "POST", body }),
  buyData: (body) => request("/services/data", { method: "POST", body }),
  // Paystack funding: returns { checkout_url, reference }
  fundWallet: (amount) =>
    request("/wallet/fund", { method: "POST", body: { amount: Number(amount), gateway: "paystack" } }),
  // Arigo -> Arigo transfers
  resolveRecipient: (recipient) =>
    request("/wallet/resolve?recipient=" + encodeURIComponent(recipient)),
  transfer: (body) => request("/wallet/transfer", { method: "POST", body }),
  // Saved beneficiaries (server-side)
  beneficiaries: (service_type) =>
    request("/beneficiaries" + (service_type ? "?service_type=" + encodeURIComponent(service_type) : "")),
  saveBeneficiary: (body) => request("/beneficiaries", { method: "POST", body }),
  deleteBeneficiary: (id) => request("/beneficiaries/delete", { method: "POST", body: { id } }),
  // KYC (Tier 2)
  kycStatus: () => request("/kyc/status"),
  // body is FormData: bvn, nin, house_no, street, city, state, nin_photo (file)
  kycSubmit: (body) => request("/kyc/submit", { method: "POST", body }),
  // Live face scan (Youverify): link to open in a WebView, and what is switched on
  faceLink: (body) => request("/face/link", { method: "POST", body }),
  faceStatus: () => request("/face/status"),
  places: () => request("/places"),
  // Bank transfer (Tier 2)
  banks: () => request("/transfer/banks"),
  resolveAccount: (bank_code, account_number) =>
    request("/transfer/resolve-account", { method: "POST", body: { bank_code, account_number } }),
  bankTransfer: (body) => request("/transfer/bank", { method: "POST", body }),
  transferStatus: (reference) => request("/transfer/status?reference=" + encodeURIComponent(reference)),
  // Account statement (exact web statement)
  statement: (from, to) => request(`/statement?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
  emailStatement: (from, to, email) => request("/statement/email", { method: "POST", body: { from, to, email } }),
  // Virtual cards (Tier 2)
  cards: () => request("/cards"),
  createCard: (body) => request("/cards/create", { method: "POST", body }),
  fundCard: (body) => request("/cards/fund", { method: "POST", body }),
  cardDetails: (body) => request("/cards/details", { method: "POST", body }),
  toggleCard: (card_id) => request("/cards/toggle", { method: "POST", body: { card_id } }),
  terminateCard: (card_id) => request("/cards/terminate", { method: "POST", body: { card_id } }),
  // Naira (Verve) cards: spend straight from the wallet
  nairaCard: () => request("/naira-card"),
  nairaCreate: (body) => request("/naira-card/create", { method: "POST", body }),
  nairaToggle: (card_id) => request("/naira-card/toggle", { method: "POST", body: { card_id } }),
  nairaDetails: (body) => request("/naira-card/details", { method: "POST", body }),
  nairaChangePin: (body) => request("/naira-card/change-pin", { method: "POST", body }),
  nairaResendPin: (card_id) => request("/naira-card/resend-pin", { method: "POST", body: { card_id } }),
  nairaShowPin: (body) => request("/naira-card/show-pin", { method: "POST", body }),
  nairaTerminate: (body) => request("/naira-card/terminate", { method: "POST", body }),
  nairaPhysical: (body) => request("/naira-card/physical", { method: "POST", body }),
  nairaActivate: (body) => request("/naira-card/activate", { method: "POST", body }),
  createPin: (pin, confirm_pin) =>
    request("/auth/pin/create", { method: "POST", body: { pin, confirm_pin } }),
  updatePin: (current_pin, new_pin, confirm_pin) =>
    request("/auth/pin/update", { method: "POST", body: { current_pin, new_pin, confirm_pin } }),
  logout: () => request("/auth/logout", { method: "POST" }),
  closeAccount: (password, reason) =>
    request("/account/close", { method: "POST", body: { password, reason } }),
  // Register this device for push notifications
  registerPushToken: (token, platform) => request("/push/register", { method: "POST", body: { token, platform } }),
};
export default request;

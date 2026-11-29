// Shared transaction helpers.

export const money = (n) =>
  "₦" + Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const CREDIT_TYPES = ["deposit", "transfer_in", "credit", "funding", "refund", "reversal"];

// Direction: transfers collapse to type "transfer" on the server, so we read
// `category` (transfer_in / transfer_out) first, then fall back to `type`.
export function isInbound(t) {
  const cat = String(t?.category || "").toLowerCase();
  if (cat === "transfer_in") return true;
  if (cat === "transfer_out") return false;
  return CREDIT_TYPES.includes(String(t?.type || "").toLowerCase());
}

// Strip provider / gateway names from anything shown to the user.
// The user should never see "Paystack" (payout gateway) or
// "Bridgecard" / "Bridge Card" (card issuer) — they just see "Card".
export function cleanDesc(s) {
  let x = String(s || "");
  // payout gateway
  x = x.replace(/paystack\s*interbank\s*transfer/ig, "Bank Transfer");
  x = x.replace(/\b(via|through|by)\s+paystack\b/ig, "");
  x = x.replace(/\bpaystack\b/ig, "");
  // card issuer -> "Card"
  x = x.replace(/\bbridge\s*card\b/ig, "Card");
  x = x.replace(/\bbridgecard\b/ig, "Card");
  x = x.replace(/\bbridge\b/ig, "");
  // tidy up doubled words the swaps can leave ("Card Card", "Card card")
  x = x.replace(/\b(card)\s+\1\b/ig, "$1");
  x = x.replace(/\s{2,}/g, " ").trim();
  return x || "Transaction";
}

// Hide the payout/VTU gateway name from the user. Returns "" for gateway
// names (so the row is dropped) and the real name otherwise.
export function cleanProvider(name) {
  const s = String(name || "").trim();
  if (!s) return "";
  if (/paystack|flutterwave|monnify|paymentpoint|bridge\s*card|bridgecard|ncwallet|ncw\b/i.test(s)) return "";
  return s;
}

// Normalise the card network label shown on a card face.
// Bridgecard cards are Visa/Mastercard underneath; never surface the
// issuer's own name. Falls back to VISA.
export function cardBrand(brand) {
  const b = String(brand || "").trim();
  if (!b || /bridge/i.test(b)) return "VISA";
  if (/master/i.test(b)) return "MASTERCARD";
  if (/visa/i.test(b)) return "VISA";
  if (/verve/i.test(b)) return "VERVE";
  return b.toUpperCase();
}

// Description for display, corrected for the final status. Bank transfers are
// first saved with "… is pending settlement"; once they settle the status
// flips to successful but the stored text can stay stale, so we fix the wording.
export function statusDesc(desc, status) {
  let x = cleanDesc(desc);
  const ok = ["success", "successful", "completed", "posted"].includes(String(status || "").toLowerCase());
  if (ok) {
    x = x.replace(/\bis\s+pending\s+settlement\b/ig, "completed");
    x = x.replace(/\bpending\s+settlement\b/ig, "completed");
    x = x.replace(/\s{2,}/g, " ").trim();
  }
  return x || "Transaction";
}

// Newest first — by created_at, falling back to id.
export function sortNewest(list) {
  const ts = (t) => {
    const d = new Date(String(t?.created_at || "").replace(" ", "T")).getTime();
    return isNaN(d) ? Number(t?.id || 0) : d;
  };
  return [...(list || [])].sort((a, b) => ts(b) - ts(a));
}

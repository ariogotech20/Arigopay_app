import * as Print from "expo-print";
import { isInbound, cleanDesc } from "./txn";

const money = (n) => "₦" + Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
function fmt(d) {
  const dt = new Date(String(d || "").replace(" ", "T"));
  return isNaN(dt) ? String(d || "—") : dt.toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function readableParty(v) {
  if (!v) return null;
  if (typeof v === "object") return v.name || v.wallet_number || v.account_number || null;
  const s = String(v);
  if (s.trim().startsWith("{")) { try { const o = JSON.parse(s); return o.name || o.wallet_number || o.account_number || null; } catch (_) { return s; } }
  return s;
}
function statusColor(s) {
  s = String(s || "").toLowerCase();
  if (["success", "successful", "completed", "posted"].includes(s)) return "#0a8f5f";
  if (["failed", "reversed", "declined"].includes(s)) return "#b3203f";
  return "#b8860b";
}

// Build the receipt HTML from a transaction-like object and open the
// system print / Save-as-PDF / share dialog (no file permissions needed).
export async function shareReceipt(t) {
  const inbound = isInbound(t);
  const amt = (inbound ? "+" : "−") + money(t.amount);
  const party = readableParty(t.recipient_details) || t.recipientName || t.party || "—";
  const rows = [
    ["Reference", t.reference],
    ["Status", (t.status || "successful")],
    [inbound ? "From" : "Recipient", party],
    ["Description", cleanDesc(t.description || (t.type ? String(t.type).replace(/_/g, " ") : "Transaction"))],
    ["Fee", t.fee != null ? money(t.fee) : null],
    ["Date", fmt(t.created_at || t.date)],
  ].filter(([, v]) => v != null && String(v).trim() !== "");

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    *{font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif}
    body{padding:30px;color:#12182b}
    .brand{font-size:24px;font-weight:800;background:linear-gradient(90deg,#1667E0,#1667E0,#1667E0);-webkit-background-clip:text;background-clip:text;color:transparent}
    .sub{color:#6b7794;font-size:12px;margin-top:2px}
    .amt{font-size:34px;font-weight:800;margin:22px 0 4px;color:${inbound ? "#0a8f5f" : "#12182b"}}
    .badge{display:inline-block;padding:5px 12px;border-radius:20px;font-size:12px;font-weight:700;text-transform:capitalize;color:${statusColor(t.status)};background:${statusColor(t.status)}1a}
    table{width:100%;border-collapse:collapse;margin-top:22px;font-size:13px}
    td{padding:12px 0;border-bottom:1px solid #eef1f7;vertical-align:top}
    td.k{color:#6b7794;width:42%}
    td.v{color:#12182b;font-weight:600;text-align:right;text-transform:capitalize}
    td.v.ref{text-transform:none;font-size:11px;color:#8a97b8}
    .foot{margin-top:26px;color:#8a97b8;font-size:10.5px;text-align:center;line-height:16px}
  </style></head><body>
    <div class="brand">Arigo Pay</div>
    <div class="sub">Transaction Receipt</div>
    <div class="amt">${esc(amt)}</div>
    <span class="badge">${esc(t.status || "successful")}</span>
    <table>
      ${rows.map(([k, v]) => `<tr><td class="k">${esc(k)}</td><td class="v ${k === "Reference" ? "ref" : ""}">${esc(v)}</td></tr>`).join("")}
    </table>
    <div class="foot">Generated from the Arigo Pay app.<br/>Keep this reference for any enquiry about this transaction.</div>
  </body></html>`;

  await Print.printAsync({ html });
}

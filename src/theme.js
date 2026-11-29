// ArigoPay — light brand system (BLUE = the real ArigoPay brand, from the logo).
// We take the PROTOTYPE'S DESIGN/LAYOUT but keep ArigoPay's own brand colour
// (the logo's royal→cyan blue), brightened/lightened for a daily-use Nigerian
// fintech. We do NOT use the prototype's green. Token NAMES are unchanged so
// every screen keeps working; only the values changed.
export const C = {
  // surfaces (faint blue-tinted light)
  ink:  "#F3F6FC",   // app background
  ink2: "#FFFFFF",   // cards, inputs, sheets
  ink3: "#EAF1FC",   // subtle fills, chips, pressed states
  line: "rgba(15,40,90,0.09)",  // hairline borders

  // brand — ArigoPay blue (logo: deep #0434CA → bright #0FA9DE), lightened
  e1: "#1667E0",     // primary brand
  e2: "#1667E0",     // alias (screens that reference e2)
  e3: "#0B50D8",     // deep brand (pressed / strong / card base)

  // status
  mint: "#0E9E6E",   // success / inbound (money in — universal green)
  rose: "#EF4D6A",   // error / outbound (money out)

  // text
  text:  "#0F1B30",  // primary text (navy-ink, from the wordmark)
  muted: "#64738F",  // secondary text (blue-grey)
};

// Balance card, primary buttons, avatar — the logo's royal → cyan blue.
export const GRAD = ["#0B50D8", "#17A6E6"];

// Soft card elevation for white cards on the light background.
export const SHADOW = {
  shadowColor: "#0B2550",
  shadowOpacity: 0.07,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};

// Per-service accent tiles (prototype's pastel service icons — minus green,
// which we don't use; "blue" is the brand tone).
export const SERVICE = {
  blue:   { fg: "#1667E0", bg: "#E6EFFD" },  // brand
  sky:    { fg: "#0FA9DE", bg: "#E1F4FB" },  // logo cyan (second brand tone)
  purple: { fg: "#7A5AF5", bg: "#EEEAFE" },
  amber:  { fg: "#E29400", bg: "#FBF1D6" },
  orange: { fg: "#F2762E", bg: "#FBEADF" },
};

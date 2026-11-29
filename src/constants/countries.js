// Matches the country list used by the web signup.
export const COUNTRIES = [
  "Nigeria", "Ghana", "Kenya", "South_africa", "Algeria", "Angola", "Botswana",
  "Burundi", "Cape_verde", "Cameroon", "Gabon", "Central_african_republic",
  "Equatorial_guinea", "Chad", "Congo_brazzaville", "Comoros", "Congo", "Djibouti",
];
export const prettyCountry = (c) => c.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

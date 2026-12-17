let currency = "EUR";

// AuthContext calls this when the user's profile loads or changes.
export const setCurrency = (code) => { currency = code || "EUR"; };

export const CURRENCIES = [
  { code: "EUR", label: "Euro (EUR)" },
  { code: "USD", label: "US dollar (USD)" },
  { code: "GBP", label: "British pound (GBP)" },
  { code: "INR", label: "Indian rupee (INR)" },
];

export const formatMoney = (value) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(Number(value) || 0);

export const currentMonthValue = () => new Date().toISOString().slice(0, 7); // "2026-12"

export const splitMonth = (value) => {
  const [year, month] = value.split("-");
  return { year, month: Number(month) };
};

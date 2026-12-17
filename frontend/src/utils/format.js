const money = new Intl.NumberFormat("en-DE", { style: "currency", currency: "EUR" });

export const formatMoney = (value) => money.format(Number(value) || 0);

export const currentMonthValue = () => new Date().toISOString().slice(0, 7); // "2026-12"

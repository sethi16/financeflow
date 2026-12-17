import { formatMoney } from "../utils/format.js";

export default function SummaryCards({ income, expenses, balance, savingsRate, totalBalance }) {
  return (
    <div className="grid gap-4 md:grid-cols-4">
      <div className="panel md:col-span-2">
        <p className="text-sm">Balance this month</p>
        <p className={`mt-1 text-3xl font-extrabold ${balance < 0 ? "text-expense" : ""}`}>{formatMoney(balance)}</p>
        <p className="mt-1 text-sm">Across all accounts: <strong>{formatMoney(totalBalance)}</strong></p>
      </div>
      <div className="panel">
        <p className="text-sm">Income</p>
        <p className="mt-1 text-2xl font-semibold text-income">{formatMoney(income)}</p>
        <p className="mt-1 text-sm">Saved: {savingsRate}%</p>
      </div>
      <div className="panel">
        <p className="text-sm">Expenses</p>
        <p className="mt-1 text-2xl font-semibold text-expense">{formatMoney(expenses)}</p>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api/client.js";
import BudgetCard from "../components/BudgetCard.jsx";
import SpendingChart from "../components/SpendingChart.jsx";
import SummaryCards from "../components/SummaryCards.jsx";
import TransactionList from "../components/TransactionList.jsx";
import TrendChart from "../components/TrendChart.jsx";
import { currentMonthValue, formatMoney, splitMonth } from "../utils/format.js";

export default function Dashboard() {
  const [month, setMonth] = useState(currentMonthValue());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    api.get("/dashboard/summary/", { params: splitMonth(month) })
      .then((res) => setData(res.data))
      .catch((err) => setError(errorMessage(err)));
  }, [month]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-extrabold">Dashboard</h1>
        <div>
          <label className="label" htmlFor="month">Month</label>
          <input id="month" type="month" className="field" value={month}
                 onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <p className="text-sm">Loading your overview…</p>}

      {data && (
        <>
          <SummaryCards income={data.income} expenses={data.expenses} balance={data.balance}
                        savingsRate={data.savings_rate} totalBalance={data.total_balance} />

          {data.budget_alerts.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-semibold">Budget alerts</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {data.budget_alerts.map((b) => <BudgetCard key={b.id} budget={b} />)}
              </div>
            </section>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <section className="panel">
              <h2 className="mb-3 font-semibold">Spending by category</h2>
              <SpendingChart data={data.by_category} />
            </section>
            <section className="panel">
              <h2 className="mb-3 font-semibold">Last 6 months</h2>
              <TrendChart data={data.trend} />
            </section>
          </div>

          {data.goals.target > 0 && (
            <p className="panel text-sm">
              Savings goals: <strong>{formatMoney(data.goals.saved)}</strong> saved of {formatMoney(data.goals.target)}.{" "}
              <Link className="font-semibold underline" to="/goals">View goals</Link>
            </p>
          )}

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Recent transactions</h2>
              <Link className="text-sm font-semibold underline" to="/transactions">See all</Link>
            </div>
            {data.recent.length ? <TransactionList items={data.recent} /> : (
              <p className="panel text-sm">Nothing recorded for this month yet.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

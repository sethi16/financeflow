import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api, { errorMessage } from "../api/client.js";
import CategoryIcon from "../components/CategoryIcon.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { currentMonthValue, formatMoney, splitMonth } from "../utils/format.js";

function Change({ value, goodWhenDown }) {
  if (value === null || value === undefined) return <span>No data for last month</span>;
  const up = value > 0;
  const bad = goodWhenDown ? up : !up && value !== 0;
  return (
    <span className={value === 0 ? "" : bad ? "text-expense" : "text-income"}>
      {up ? "+" : ""}{value}% vs last month
    </span>
  );
}

export default function Reports() {
  const [month, setMonth] = useState(currentMonthValue());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    api.get("/reports/monthly/", { params: splitMonth(month) })
      .then((r) => setData(r.data))
      .catch((e) => setError(errorMessage(e)));
  }, [month]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-extrabold">Monthly report</h1>
        <div>
          <label className="label" htmlFor="r-month">Month</label>
          <input id="r-month" type="month" className="field" value={month}
                 onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}

      {data && data.income === 0 && data.expenses === 0 && (
        <EmptyState image="reports" title="Nothing to report" text="There are no transactions in this month. Pick another month or add some transactions." />
      )}

      {data && (data.income > 0 || data.expenses > 0) && (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="panel"><p className="text-sm">Income</p>
              <p className="text-2xl font-semibold text-income">{formatMoney(data.income)}</p>
              <p className="text-sm"><Change value={data.vs_previous.income_change_pct} /></p></div>
            <div className="panel"><p className="text-sm">Expenses</p>
              <p className="text-2xl font-semibold text-expense">{formatMoney(data.expenses)}</p>
              <p className="text-sm"><Change value={data.vs_previous.expenses_change_pct} goodWhenDown /></p></div>
            <div className="panel"><p className="text-sm">Saved</p>
              <p className="text-2xl font-semibold">{formatMoney(data.saved)}</p>
              <p className="text-sm">Savings rate {data.savings_rate}%</p></div>
            <div className="panel"><p className="text-sm">Average per day</p>
              <p className="text-2xl font-semibold">{formatMoney(data.average_daily_spend)}</p>
              <p className="text-sm">Spent each day</p></div>
          </div>

          <section className="panel">
            <h2 className="mb-3 font-semibold">Daily spending</h2>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.daily}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip formatter={(v) => formatMoney(v)} labelFormatter={(d) => `Day ${d}`} />
                <Bar dataKey="expenses" name="Spent" fill="#C2410C" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="panel">
              <h2 className="mb-3 font-semibold">Where the money went</h2>
              {data.by_category.length === 0 ? <p className="text-sm">No expenses this month.</p> : (
                <ul className="space-y-3">
                  {data.by_category.map((c) => (
                    <li key={c.category}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2"><CategoryIcon name={c.category} color={c.color} size={26} />{c.category}</span>
                        <span>{formatMoney(c.total)} ({c.percent}%)</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-page">
                        <div className="h-full" style={{ width: `${c.percent}%`, backgroundColor: c.color }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="panel">
              <h2 className="mb-3 font-semibold">Biggest expenses</h2>
              {data.top_expenses.length === 0 ? <p className="text-sm">No expenses this month.</p> : (
                <ol className="space-y-3">
                  {data.top_expenses.map((t) => (
                    <li key={t.id} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <CategoryIcon name={t.category_name} color={t.category_color || "#6B7280"} size={26} />
                        <span>{t.description || t.category_name || "Expense"}<br /><span className="text-xs">{t.date}</span></span>
                      </span>
                      <strong className="text-expense">{formatMoney(t.amount)}</strong>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

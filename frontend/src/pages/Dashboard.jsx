import { useEffect, useState } from "react";
import api, { errorMessage } from "../api/client.js";
import SpendingChart from "../components/SpendingChart.jsx";
import SummaryCards from "../components/SummaryCards.jsx";
import TrendChart from "../components/TrendChart.jsx";
import { currentMonthValue } from "../utils/format.js";

export default function Dashboard() {
  const [month, setMonth] = useState(currentMonthValue());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const [year, m] = month.split("-");
    setError("");
    api.get("/dashboard/summary/", { params: { year, month: Number(m) } })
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
          <SummaryCards income={data.income} expenses={data.expenses} balance={data.balance} />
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
        </>
      )}
    </div>
  );
}

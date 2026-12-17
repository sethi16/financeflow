import { useEffect, useState } from "react";
import api, { errorMessage } from "../api/client.js";
import { formatMoney } from "../utils/format.js";

let nextId = 1;
const blankItem = () => ({ id: nextId++, name: "", amount: "", frequency: "monthly", group: "needs" });

const GROUPS = { needs: "Needs", wants: "Wants", savings: "Savings" };
const STATUS_TEXT = {
  within: "Within target", over: "Over target", on_track: "On track",
  below: "Below target", deficit: "Spending exceeds income", no_income: "Enter income",
};
const STATUS_COLOR = {
  within: "bg-income", on_track: "bg-income", over: "bg-expense", deficit: "bg-expense", below: "bg-warn", no_income: "bg-line",
};

export default function Calculator() {
  const [income, setIncome] = useState("");
  const [items, setItems] = useState([blankItem()]);
  const [goalAmount, setGoalAmount] = useState("");
  const [existing, setExisting] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  // Recalculate on the server 400 ms after the last change.
  useEffect(() => {
    const filled = items.filter((i) => i.name.trim() && Number(i.amount) > 0);
    const payload = {
      monthly_income: income || "0",
      items: filled.map(({ name, amount, frequency, group }) => ({ name, amount, frequency, group })),
      existing_savings: existing || "0",
      ...(Number(goalAmount) > 0 ? { goal_amount: goalAmount } : {}),
    };
    let cancelled = false;
    const timer = setTimeout(() => {
      api.post("/calculator/", payload)
        .then((res) => { if (!cancelled) { setResult(res.data); setError(""); } })
        .catch((err) => { if (!cancelled) setError(errorMessage(err)); });
    }, 400);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [income, items, goalAmount, existing]);

  const update = (id, field) => (e) =>
    setItems(items.map((i) => (i.id === id ? { ...i, [field]: e.target.value } : i)));

  async function prefill() {
    setNote("");
    try {
      const { data } = await api.get("/calculator/prefill/");
      if (!data.months_used) {
        setNote("No transactions from the last 3 full months yet, so there is nothing to load.");
        return;
      }
      setIncome(String(data.monthly_income));
      setItems(data.items.map((i) => ({ ...i, id: nextId++, amount: String(i.amount) })));
      setNote(`Loaded monthly averages from your last ${data.months_used} month(s) of transactions.`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const rule = result?.rule_50_30_20;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Expense calculator</h1>
      <p className="max-w-2xl text-sm">
        Add your income and regular costs. Weekly and yearly amounts are converted to monthly, then compared with the 50/30/20 rule:
        50% needs, 30% wants, 20% savings.
      </p>
      {error && <p className="error" role="alert">{error}</p>}

      <div className="grid gap-6 md:grid-cols-5">
        <section className="panel space-y-4 md:col-span-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="grow">
              <label className="label" htmlFor="c-income">Monthly income (after tax)</label>
              <input id="c-income" type="number" step="0.01" min="0" className="field" value={income}
                     onChange={(e) => setIncome(e.target.value)} />
            </div>
            <button className="btn-quiet" onClick={prefill}>Load from my transactions</button>
          </div>
          {note && <p className="text-sm">{note}</p>}

          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="grid grid-cols-2 gap-2 md:grid-cols-12">
                <input aria-label="Item name" placeholder="Item, e.g. Rent" maxLength={60} className="field col-span-2 md:col-span-4"
                       value={item.name} onChange={update(item.id, "name")} />
                <input aria-label="Amount" type="number" step="0.01" min="0" placeholder="Amount" className="field md:col-span-2"
                       value={item.amount} onChange={update(item.id, "amount")} />
                <select aria-label="How often" className="field md:col-span-2" value={item.frequency} onChange={update(item.id, "frequency")}>
                  <option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option>
                </select>
                <select aria-label="Group" className="field md:col-span-3" value={item.group} onChange={update(item.id, "group")}>
                  <option value="needs">Need</option><option value="wants">Want</option><option value="savings">Saving</option>
                </select>
                <button aria-label="Remove item" className="btn-quiet md:col-span-1"
                        onClick={() => setItems(items.length > 1 ? items.filter((i) => i.id !== item.id) : [blankItem()])}>
                  ×
                </button>
              </div>
            ))}
          </div>
          <button className="btn-quiet" onClick={() => setItems([...items, blankItem()])}>Add item</button>

          <div className="grid gap-3 border-t border-line pt-4 md:grid-cols-2">
            <div>
              <label className="label" htmlFor="c-goal">Savings goal (optional)</label>
              <input id="c-goal" type="number" step="0.01" min="0" className="field" value={goalAmount}
                     onChange={(e) => setGoalAmount(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="c-existing">Already saved</label>
              <input id="c-existing" type="number" step="0.01" min="0" className="field" value={existing}
                     onChange={(e) => setExisting(e.target.value)} />
            </div>
          </div>
        </section>

        <section className="space-y-4 md:col-span-2" aria-live="polite">
          {result && (
            <>
              <div className="panel">
                <p className="text-sm">Left over each month</p>
                <p className={`mt-1 text-3xl font-extrabold ${result.totals.remaining < 0 ? "text-expense" : "text-income"}`}>
                  {formatMoney(result.totals.remaining)}
                </p>
                <p className="mt-1 text-sm">Savings rate: <strong>{result.savings_rate}%</strong></p>
                <p className="text-sm">Spending: {formatMoney(result.totals.spending)} per month</p>
                <p className="mt-2 text-sm">
                  Over a year: {formatMoney(result.yearly.savings)} saved from {formatMoney(result.yearly.income)} income.
                </p>
              </div>

              <div className="panel space-y-3">
                <h2 className="font-semibold">50/30/20 check</h2>
                {["needs", "wants", "savings"].map((key) => {
                  const r = rule[key];
                  const width = Math.max(0, Math.min(100, r.actual_pct));
                  return (
                    <div key={key}>
                      <div className="flex justify-between text-sm">
                        <span>{GROUPS[key]}: {formatMoney(r.actual)} ({r.actual_pct}%)</span>
                        <span>Target {r.target_pct}%</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-page"
                           role="progressbar" aria-valuenow={width} aria-valuemin={0} aria-valuemax={100}>
                        <div className={`h-full ${STATUS_COLOR[r.status]}`} style={{ width: `${width}%` }} />
                      </div>
                      <p className="mt-1 text-xs">{STATUS_TEXT[r.status]}</p>
                    </div>
                  );
                })}
              </div>

              {result.goal && <p className="panel text-sm">{result.goal.message}</p>}
              {result.warnings.map((w) => <p key={w} className="error">{w}</p>)}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

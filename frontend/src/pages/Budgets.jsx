import { useCallback, useEffect, useState } from "react";
import api, { errorMessage } from "../api/client.js";
import BudgetCard from "../components/BudgetCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { currentMonthValue } from "../utils/format.js";

export default function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ category: "", month: currentMonthValue(), limit_amount: "" });
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [b, c] = await Promise.all([api.get("/budgets/"), api.get("/categories/")]);
      setBudgets(b.data);
      setCategories(c.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/budgets/", { category: form.category, month: `${form.month}-01`, limit_amount: form.limit_amount });
      setForm({ ...form, limit_amount: "" });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function remove(b) {
    if (!window.confirm("Delete this budget?")) return;
    try { await api.delete(`/budgets/${b.id}/`); load(); } catch (err) { setError(errorMessage(err)); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Budgets</h1>
      {error && <p className="error" role="alert">{error}</p>}

      <form onSubmit={handleSubmit} className="panel grid gap-4 md:grid-cols-4 md:items-end">
        <div>
          <label className="label" htmlFor="b-category">Category</label>
          <select id="b-category" className="field" required value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}>
            <option value="">Choose a category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="b-month">Month</label>
          <input id="b-month" type="month" className="field" required value={form.month}
                 onChange={(e) => setForm({ ...form, month: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="b-limit">Monthly limit</label>
          <input id="b-limit" type="number" step="0.01" min="0.01" className="field" required value={form.limit_amount}
                 onChange={(e) => setForm({ ...form, limit_amount: e.target.value })} />
        </div>
        <button className="btn">Set budget</button>
      </form>

      {budgets.length === 0 ? (
        <EmptyState image="budgets" title="No budgets yet" text="Set a monthly limit for a category and watch the bar fill as you spend." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {budgets.map((b) => <BudgetCard key={b.id} budget={b} onDelete={remove} />)}
        </div>
      )}
    </div>
  );
}

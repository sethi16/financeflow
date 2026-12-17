import { useCallback, useEffect, useState } from "react";
import api, { errorMessage } from "../api/client.js";
import EmptyState from "../components/EmptyState.jsx";
import GoalCard from "../components/GoalCard.jsx";

const EMPTY = { name: "", target_amount: "", deadline: "" };

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  const load = useCallback(() =>
    api.get("/goals/").then((r) => setGoals(r.data)).catch((e) => setError(errorMessage(e))), []);
  useEffect(() => { load(); }, [load]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/goals/", { ...form, deadline: form.deadline || null });
      setForm(EMPTY);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function remove(g) {
    if (!window.confirm(`Delete the goal "${g.name}"?`)) return;
    try { await api.delete(`/goals/${g.id}/`); load(); } catch (err) { setError(errorMessage(err)); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Savings goals</h1>
      {error && <p className="error" role="alert">{error}</p>}

      <form onSubmit={handleSubmit} className="panel grid gap-4 md:grid-cols-4 md:items-end">
        <div>
          <label className="label" htmlFor="g-name">Goal</label>
          <input id="g-name" className="field" maxLength={80} required value={form.name}
                 onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="g-target">Target amount</label>
          <input id="g-target" type="number" step="0.01" min="0.01" className="field" required value={form.target_amount}
                 onChange={(e) => setForm({ ...form, target_amount: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="g-deadline">Target date (optional)</label>
          <input id="g-deadline" type="date" className="field" value={form.deadline}
                 onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
        </div>
        <button className="btn">Create goal</button>
      </form>

      {goals.length === 0 ? (
        <EmptyState image="goals" title="No goals yet" text="Create a goal, like an emergency fund or a trip, and add savings as you go." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g) => <GoalCard key={g.id} goal={g} onChange={load} onDelete={remove} />)}
        </div>
      )}
    </div>
  );
}

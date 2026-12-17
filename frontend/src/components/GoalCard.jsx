import { useState } from "react";
import api, { errorMessage } from "../api/client.js";
import { formatMoney } from "../utils/format.js";

export default function GoalCard({ goal, onChange, onDelete }) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  async function contribute(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post(`/goals/${goal.id}/contribute/`, { amount });
      setAmount("");
      onChange();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="panel">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-semibold">{goal.name}</p>
          <p className="text-sm">{goal.deadline ? `Target date: ${goal.deadline}` : "No deadline"}</p>
        </div>
        <button className="text-sm font-medium text-expense underline" onClick={() => onDelete(goal)}>Delete</button>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-page" role="progressbar"
           aria-valuenow={Math.min(100, goal.percent)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-income" style={{ width: `${Math.min(100, goal.percent)}%` }} />
      </div>
      <p className="mt-2 text-sm">
        {formatMoney(goal.saved_amount)} of {formatMoney(goal.target_amount)} ({goal.percent}%)
      </p>
      {goal.is_complete ? (
        <p className="mt-2 text-sm font-semibold text-income">Goal reached.</p>
      ) : (
        <>
          {goal.monthly_needed && <p className="mt-1 text-sm">Save {formatMoney(goal.monthly_needed)} per month to finish on time.</p>}
          {error && <p className="error mt-2" role="alert">{error}</p>}
          <form onSubmit={contribute} className="mt-3 flex gap-2">
            <label className="sr-only" htmlFor={`add-${goal.id}`}>Amount to add</label>
            <input id={`add-${goal.id}`} type="number" step="0.01" min="0.01" required className="field"
                   placeholder="Amount to add" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <button className="btn whitespace-nowrap">Add savings</button>
          </form>
        </>
      )}
    </div>
  );
}

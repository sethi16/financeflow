import { formatMoney } from "../utils/format.js";

export default function BudgetCard({ budget, onDelete }) {
  const spent = Number(budget.spent);
  const limit = Number(budget.limit_amount);
  const pct = Math.min(100, Math.round((spent / limit) * 100));
  const over = spent > limit;

  return (
    <div className="panel">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-semibold">{budget.category_name}</p>
          <p className="text-sm">{budget.month.slice(0, 7)}</p>
        </div>
        <button className="text-sm font-medium text-expense underline" onClick={() => onDelete(budget)}>
          Delete
        </button>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-page" role="progressbar"
           aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full ${over ? "bg-expense" : "bg-income"}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-sm">
        {formatMoney(spent)} of {formatMoney(limit)} spent
        {over && <strong className="ml-1 text-expense">Over budget by {formatMoney(spent - limit)}</strong>}
      </p>
    </div>
  );
}

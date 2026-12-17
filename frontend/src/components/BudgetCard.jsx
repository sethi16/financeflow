import { formatMoney } from "../utils/format.js";
import CategoryIcon from "./CategoryIcon.jsx";

const BAR = { ok: "bg-income", warning: "bg-warn", over: "bg-expense" };
const NOTE = { ok: "", warning: "Close to the limit", over: "Over budget" };

export default function BudgetCard({ budget, onDelete }) {
  const spent = Number(budget.spent);
  const limit = Number(budget.limit_amount);
  const width = Math.min(100, budget.percent_used);

  return (
    <div className="panel">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <CategoryIcon name={budget.category_name} />
          <div>
            <p className="font-semibold">{budget.category_name}</p>
            <p className="text-sm">{budget.month.slice(0, 7)}</p>
          </div>
        </div>
        {onDelete && (
          <button className="text-sm font-medium text-expense underline" onClick={() => onDelete(budget)}>Delete</button>
        )}
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-page" role="progressbar"
           aria-valuenow={width} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full ${BAR[budget.status]}`} style={{ width: `${width}%` }} />
      </div>
      <p className="mt-2 text-sm">
        {formatMoney(spent)} of {formatMoney(limit)} ({budget.percent_used}%)
        {NOTE[budget.status] && <strong className={`ml-2 ${budget.status === "over" ? "text-expense" : "text-warn"}`}>{NOTE[budget.status]}</strong>}
      </p>
    </div>
  );
}

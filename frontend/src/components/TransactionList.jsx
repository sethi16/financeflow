import { formatMoney } from "../utils/format.js";
import CategoryIcon from "./CategoryIcon.jsx";

export default function TransactionList({ items, onEdit, onDelete }) {
  const editable = Boolean(onEdit);
  return (
    <div className="panel overflow-x-auto p-0">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line">
          <tr>
            <th className="px-4 py-3 font-semibold">Date</th>
            <th className="px-4 py-3 font-semibold">Category</th>
            <th className="px-4 py-3 font-semibold">Account</th>
            <th className="px-4 py-3 font-semibold">Note</th>
            <th className="px-4 py-3 text-right font-semibold">Amount</th>
            {editable && <th className="px-4 py-3"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {items.map((t) => (
            <tr key={t.id} className="border-b border-line last:border-0">
              <td className="whitespace-nowrap px-4 py-3">{t.date}</td>
              <td className="px-4 py-3">
                <span className="flex items-center gap-2">
                  <CategoryIcon name={t.category_name} color={t.category_color || "#6B7280"} />
                  {t.category_name || "None"}
                </span>
              </td>
              <td className="px-4 py-3">{t.account_name || "None"}</td>
              <td className="px-4 py-3">{t.description}</td>
              <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${t.type === "income" ? "text-income" : "text-expense"}`}>
                {t.type === "income" ? "+" : "-"}{formatMoney(t.amount)}
              </td>
              {editable && (
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button className="mr-3 font-medium underline" onClick={() => onEdit(t)}>Edit</button>
                  <button className="font-medium text-expense underline" onClick={() => onDelete(t)}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

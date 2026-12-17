import { formatMoney } from "../utils/format.js";

export default function TransactionList({ items, onEdit, onDelete }) {
  if (!items.length) {
    return <p className="panel text-sm">No transactions yet. Add your first one above.</p>;
  }
  return (
    <div className="panel overflow-x-auto p-0">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line">
          <tr>
            <th className="px-4 py-3 font-semibold">Date</th>
            <th className="px-4 py-3 font-semibold">Category</th>
            <th className="px-4 py-3 font-semibold">Note</th>
            <th className="px-4 py-3 text-right font-semibold">Amount</th>
            <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((t) => (
            <tr key={t.id} className="border-b border-line last:border-0">
              <td className="px-4 py-3">{t.date}</td>
              <td className="px-4 py-3">{t.category_name || "None"}</td>
              <td className="px-4 py-3">{t.description}</td>
              <td className={`px-4 py-3 text-right font-semibold ${t.type === "income" ? "text-income" : "text-expense"}`}>
                {t.type === "income" ? "+" : "-"}{formatMoney(t.amount)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <button className="mr-3 font-medium underline" onClick={() => onEdit(t)}>Edit</button>
                <button className="font-medium text-expense underline" onClick={() => onDelete(t)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

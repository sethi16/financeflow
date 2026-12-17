import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatMoney } from "../utils/format.js";

export default function SpendingChart({ data }) {
  if (!data.length) {
    return <p className="text-sm">No expenses this month. Add a transaction to see your spending split.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={data} dataKey="total" nameKey="category" innerRadius={55} outerRadius={90} paddingAngle={2}>
          {data.map((row, i) => <Cell key={i} fill={row.color} />)}
        </Pie>
        <Tooltip formatter={(v) => formatMoney(v)} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

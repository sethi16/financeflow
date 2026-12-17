import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatMoney } from "../utils/format.js";

const COLORS = ["#14313B", "#1B8A6B", "#C2410C", "#6B8F9C", "#D9A441", "#7A5C8E", "#9AA9AE"];

export default function SpendingChart({ data }) {
  if (!data.length) {
    return <p className="text-sm">No expenses this month. Add a transaction to see your spending split.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={data} dataKey="total" nameKey="category" innerRadius={55} outerRadius={90} paddingAngle={2}>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip formatter={(v) => formatMoney(v)} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

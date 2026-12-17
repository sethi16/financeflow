import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney } from "../utils/format.js";

export default function TrendChart({ data }) {
  if (!data.length) {
    return <p className="text-sm">Your monthly income and expenses will appear here.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip formatter={(v) => formatMoney(v)} />
        <Legend />
        <Bar dataKey="income" name="Income" fill="#1B8A6B" radius={[3, 3, 0, 0]} />
        <Bar dataKey="expenses" name="Expenses" fill="#C2410C" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

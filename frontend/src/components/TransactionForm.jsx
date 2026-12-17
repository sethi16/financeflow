import { useState } from "react";

const empty = (accounts) => ({
  type: "expense",
  amount: "",
  category: "",
  account: accounts[0]?.id ?? "",
  description: "",
  date: new Date().toISOString().slice(0, 10),
  frequency: "one_time",
});

export default function TransactionForm({ categories, accounts, initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(
    initial ? { ...initial, category: initial.category ?? "", account: initial.account ?? "" } : empty(accounts)
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.amount || Number(form.amount) <= 0) return setError("Amount must be greater than zero.");
    setError("");
    setSaving(true);
    try {
      await onSubmit({ ...form, category: form.category || null, account: form.account || null });
      if (!initial) setForm(empty(accounts));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="panel grid gap-4 md:grid-cols-3">
      {error && <p className="error md:col-span-3" role="alert">{error}</p>}
      <div>
        <label className="label" htmlFor="type">Type</label>
        <select id="type" className="field" value={form.type} onChange={set("type")}>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="amount">Amount</label>
        <input id="amount" type="number" step="0.01" min="0.01" className="field" value={form.amount} onChange={set("amount")} />
      </div>
      <div>
        <label className="label" htmlFor="date">Date</label>
        <input id="date" type="date" className="field" value={form.date} onChange={set("date")} required />
      </div>
      <div>
        <label className="label" htmlFor="category">Category</label>
        <select id="category" className="field" value={form.category} onChange={set("category")}>
          <option value="">No category</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="account">Account</label>
        <select id="account" className="field" value={form.account} onChange={set("account")}>
          <option value="">No account</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="frequency">Repeats</label>
        <select id="frequency" className="field" value={form.frequency} onChange={set("frequency")}>
          <option value="one_time">One time</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>
      <div className="md:col-span-3">
        <label className="label" htmlFor="description">Note</label>
        <input id="description" maxLength={255} className="field" value={form.description} onChange={set("description")} />
      </div>
      <div className="flex gap-2 md:col-span-3">
        <button className="btn" disabled={saving}>{initial ? "Save changes" : "Add transaction"}</button>
        {onCancel && <button type="button" className="btn-quiet" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

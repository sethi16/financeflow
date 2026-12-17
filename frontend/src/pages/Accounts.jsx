import { useCallback, useEffect, useState } from "react";
import api, { errorMessage } from "../api/client.js";
import EmptyState from "../components/EmptyState.jsx";
import { formatMoney } from "../utils/format.js";

const KINDS = [["cash", "Cash"], ["bank", "Bank account"], ["card", "Credit card"], ["savings", "Savings"]];
const KIND_LABEL = Object.fromEntries(KINDS);

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState({ name: "", kind: "bank", opening_balance: "0" });
  const [error, setError] = useState("");

  const load = useCallback(() =>
    api.get("/accounts/").then((r) => setAccounts(r.data)).catch((e) => setError(errorMessage(e))), []);
  useEffect(() => { load(); }, [load]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/accounts/", form);
      setForm({ name: "", kind: "bank", opening_balance: "0" });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function remove(a) {
    if (!window.confirm(`Delete ${a.name}? Its transactions stay, but lose the account.`)) return;
    try { await api.delete(`/accounts/${a.id}/`); load(); } catch (err) { setError(errorMessage(err)); }
  }

  const total = accounts.reduce((sum, a) => sum + Number(a.balance), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-extrabold">Accounts</h1>
        <p className="text-sm">Total: <strong className="text-lg">{formatMoney(total)}</strong></p>
      </div>
      {error && <p className="error" role="alert">{error}</p>}

      <form onSubmit={handleSubmit} className="panel grid gap-4 md:grid-cols-4 md:items-end">
        <div>
          <label className="label" htmlFor="a-name">Name</label>
          <input id="a-name" className="field" maxLength={60} required value={form.name}
                 onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="a-kind">Type</label>
          <select id="a-kind" className="field" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
            {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="a-open">Opening balance</label>
          <input id="a-open" type="number" step="0.01" className="field" required value={form.opening_balance}
                 onChange={(e) => setForm({ ...form, opening_balance: e.target.value })} />
        </div>
        <button className="btn">Add account</button>
      </form>

      {accounts.length === 0 ? (
        <EmptyState image="accounts" title="No accounts yet" text="Add a cash wallet, bank account or card to see where your money is." />
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {accounts.map((a) => (
            <div key={a.id} className="panel">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">{a.name}</p>
                  <p className="text-sm">{KIND_LABEL[a.kind]}</p>
                </div>
                <button className="text-sm font-medium text-expense underline" onClick={() => remove(a)}>Delete</button>
              </div>
              <p className={`mt-3 text-2xl font-extrabold ${Number(a.balance) < 0 ? "text-expense" : ""}`}>{formatMoney(a.balance)}</p>
              <p className="text-sm">Opened with {formatMoney(a.opening_balance)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

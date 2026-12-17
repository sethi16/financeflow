import { useCallback, useEffect, useState } from "react";
import api, { errorMessage } from "../api/client.js";
import TransactionForm from "../components/TransactionForm.jsx";
import TransactionList from "../components/TransactionList.jsx";

export default function Transactions() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [t, c] = await Promise.all([
        api.get("/transactions/", { params: filter ? { type: filter } : {} }),
        api.get("/categories/"),
      ]);
      setItems(t.data);
      setCategories(c.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  // Forms call these; they throw a readable Error if the API rejects the data.
  async function save(payload) {
    try {
      if (editing) await api.put(`/transactions/${editing.id}/`, payload);
      else await api.post("/transactions/", payload);
    } catch (err) {
      throw new Error(errorMessage(err));
    }
    setEditing(null);
    load();
  }

  async function remove(t) {
    if (!window.confirm("Delete this transaction?")) return;
    try {
      await api.delete(`/transactions/${t.id}/`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Transactions</h1>
      {error && <p className="error" role="alert">{error}</p>}

      <TransactionForm
        key={editing ? editing.id : "new"}
        categories={categories}
        initial={editing}
        onSubmit={save}
        onCancel={editing ? () => setEditing(null) : undefined}
      />

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium" htmlFor="filter">Show</label>
        <select id="filter" className="field w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All</option>
          <option value="income">Income</option>
          <option value="expense">Expenses</option>
        </select>
      </div>

      <TransactionList items={items} onEdit={setEditing} onDelete={remove} />
    </div>
  );
}

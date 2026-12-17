import { useCallback, useEffect, useState } from "react";
import api, { errorMessage } from "../api/client.js";
import EmptyState from "../components/EmptyState.jsx";
import Pagination from "../components/Pagination.jsx";
import TransactionForm from "../components/TransactionForm.jsx";
import TransactionList from "../components/TransactionList.jsx";
import useDebounce from "../utils/useDebounce.js";

const NO_FILTERS = { search: "", type: "", category: "", account: "", date_from: "", date_to: "" };
const PAGE_SIZE = 15;

export default function Transactions() {
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const search = useDebounce(filters.search);

  // A string key keeps `params` stable until a real filter value changes.
  const queryKey = JSON.stringify({ ...filters, search });
  const params = useCallback(
    () => Object.fromEntries(Object.entries(JSON.parse(queryKey)).filter(([, v]) => v !== "")),
    [queryKey]
  );

  const load = useCallback(async () => {
    setError("");
    try {
      const [t, c, a] = await Promise.all([
        api.get("/transactions/", { params: { ...params(), page, page_size: PAGE_SIZE } }),
        api.get("/categories/"),
        api.get("/accounts/"),
      ]);
      setItems(t.data.results);
      setCount(t.data.count);
      setCategories(c.data);
      setAccounts(a.data);
    } catch (err) {
      if (err.response?.status === 404 && page > 1) setPage(1); // page no longer exists
      else setError(errorMessage(err));
    }
  }, [params, page]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (field) => (e) => { setPage(1); setFilters({ ...filters, [field]: e.target.value }); };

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

  async function exportCsv() {
    try {
      const res = await api.get("/transactions/export/", { params: params(), responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const link = Object.assign(document.createElement("a"), { href: url, download: "financeflow-transactions.csv" });
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const filtered = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Transactions</h1>
      {error && <p className="error" role="alert">{error}</p>}

      <TransactionForm
        key={editing ? editing.id : `new-${accounts.length}`}
        categories={categories}
        accounts={accounts}
        initial={editing}
        onSubmit={save}
        onCancel={editing ? () => setEditing(null) : undefined}
      />

      <section className="panel grid gap-3 md:grid-cols-6">
        <div className="md:col-span-2">
          <label className="label" htmlFor="f-search">Search</label>
          <input id="f-search" className="field" placeholder="Note or category" value={filters.search} onChange={setFilter("search")} />
        </div>
        <div>
          <label className="label" htmlFor="f-type">Type</label>
          <select id="f-type" className="field" value={filters.type} onChange={setFilter("type")}>
            <option value="">All</option><option value="income">Income</option><option value="expense">Expenses</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-category">Category</label>
          <select id="f-category" className="field" value={filters.category} onChange={setFilter("category")}>
            <option value="">All</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-account">Account</label>
          <select id="f-account" className="field" value={filters.account} onChange={setFilter("account")}>
            <option value="">All</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button className="btn-quiet w-full" onClick={exportCsv}>Export CSV</button>
        </div>
        <div>
          <label className="label" htmlFor="f-from">From</label>
          <input id="f-from" type="date" className="field" value={filters.date_from} onChange={setFilter("date_from")} />
        </div>
        <div>
          <label className="label" htmlFor="f-to">To</label>
          <input id="f-to" type="date" className="field" value={filters.date_to} onChange={setFilter("date_to")} />
        </div>
        {filtered && (
          <div className="flex items-end">
            <button className="btn-quiet" onClick={() => { setPage(1); setFilters(NO_FILTERS); }}>Clear filters</button>
          </div>
        )}
      </section>

      {items.length === 0 ? (
        <EmptyState image="transactions"
                    title={filtered ? "No matching transactions" : "No transactions yet"}
                    text={filtered ? "Try different filters or clear them." : "Add your first income or expense with the form above."} />
      ) : (
        <>
          <TransactionList items={items} onEdit={setEditing} onDelete={remove} />
          <Pagination page={page} count={count} pageSize={PAGE_SIZE} onChange={setPage} />
        </>
      )}
    </div>
  );
}

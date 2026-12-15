import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus, Search, SlidersHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import { getErrorMessage, transactionsApi } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { EmptyState, ErrorState, LoadingState, PageHeading, SecondaryButton } from "../components/UI.jsx";
import TransactionTable from "../components/TransactionTable.jsx";

const initialFilters = { q: "", type: "all", category: "all", from: "", to: "", sort: "newest" };
const categories = ["Food", "Education", "Shopping", "Transport", "Entertainment", "Health", "Bills", "Other"];

export default function Transactions() {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], pagination: { pages: 0, total: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const notify = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await transactionsApi.list({ ...filters, page, limit: 10 });
      setResult(data);
      setError("");
    } catch (e) {
      setError(getErrorMessage(e));
      notify(getErrorMessage(e), "error");
    } finally { setLoading(false); }
  }, [filters, page, notify]);
  useEffect(() => { load(); }, [load]);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };
  const remove = async (item) => {
    if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`)) return;
    setDeletingId(item._id);
    try { await transactionsApi.remove(item._id); notify("Transaction deleted."); await load(); }
    catch (e) { notify(getErrorMessage(e), "error"); }
    finally { setDeletingId(""); }
  };

  return (
    <div className="animate-rise-in">
      <PageHeading eyebrow="Your money activity" title="Transactions" description="Review, search, and manage every entry." action={<Link to="/transactions/new" className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#205b47]"><Plus size={16} /> Add transaction</Link>} />
      <section className="card mb-5 p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#57665d]"><SlidersHorizontal size={15} /> Refine transactions</div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative sm:col-span-2"><Search size={16} className="absolute left-3 top-3 text-[#9aa69e]" /><input aria-label="Search transaction title" className="field pl-9" placeholder="Search title..." value={filters.q} onChange={(e) => updateFilter("q", e.target.value)} /></div>
          <select aria-label="Filter by transaction type" className="field" value={filters.type} onChange={(e) => updateFilter("type", e.target.value)}><option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option></select>
          <select aria-label="Filter by category" className="field" value={filters.category} onChange={(e) => updateFilter("category", e.target.value)}><option value="all">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
          <input aria-label="Start date" className="field" type="date" value={filters.from} onChange={(e) => updateFilter("from", e.target.value)} />
          <input aria-label="End date" className="field" type="date" min={filters.from || undefined} value={filters.to} onChange={(e) => updateFilter("to", e.target.value)} />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-[11px] text-muted">{result.pagination.total} transaction{result.pagination.total === 1 ? "" : "s"} found</p><div className="flex items-center gap-2"><label className="text-xs text-muted" htmlFor="sort">Sort by</label><select id="sort" className="rounded-lg border border-[#dfe7e1] bg-white px-2.5 py-1.5 text-xs text-[#526158] outline-none" value={filters.sort} onChange={(e) => updateFilter("sort", e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></div></div>
      </section>
      <section className="card overflow-hidden">
        {loading ? <LoadingState label="Loading transactions..." /> : error ? <ErrorState message={error} onRetry={load} /> : result.data.length ? <><TransactionTable items={result.data} onDelete={remove} deletingId={deletingId} /><div className="flex items-center justify-between border-t border-[#edf1ed] px-5 py-3.5"><span className="text-xs text-muted">Page {page} of {Math.max(result.pagination.pages, 1)}</span><div className="flex gap-2"><SecondaryButton className="px-2.5 py-2" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft size={16} /> <span className="sr-only">Previous page</span></SecondaryButton><SecondaryButton className="px-2.5 py-2" disabled={page >= result.pagination.pages} onClick={() => setPage((current) => current + 1)}><span className="sr-only">Next page</span><ChevronRight size={16} /></SecondaryButton></div></div></> : <EmptyState title={filters.q || filters.type !== "all" || filters.category !== "all" || filters.from || filters.to ? "No matching transactions" : "No transactions yet"} description={filters.q || filters.type !== "all" || filters.category !== "all" || filters.from || filters.to ? "Try adjusting your filters to find what you’re looking for." : "Add your first transaction and your activity will show up here."} action={!result.pagination.total && !filters.q && filters.type === "all" && filters.category === "all" ? <Link to="/transactions/new" className="inline-flex items-center gap-2 text-sm font-semibold text-leaf"><Plus size={15} />Add transaction</Link> : undefined} /> }
      </section>
      <div className="mt-4 flex justify-end"><Link to="/reports" className="inline-flex items-center gap-2 text-xs font-semibold text-[#738077] hover:text-forest"><Download size={14} /> Export transactions from Reports</Link></div>
    </div>
  );
}

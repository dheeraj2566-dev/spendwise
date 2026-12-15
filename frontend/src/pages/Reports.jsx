import { useCallback, useEffect, useState } from "react";
import { Download, FileSpreadsheet, TrendingDown, TrendingUp } from "lucide-react";
import { getErrorMessage, reportsApi, transactionsApi } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { money, monthLabel } from "../utils/format.js";
import { EmptyState, ErrorState, LoadingState, PageHeading, PrimaryButton } from "../components/UI.jsx";

const colors = ["#397e5d", "#8db99a", "#d0a66f", "#718da8", "#a886bd", "#d08b82", "#c5bd82", "#91aaa2"];

export default function Reports() {
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const notify = useToast();
  const load = useCallback(async () => {
    setLoading(true);
    try { const response = await reportsApi.monthly(month, year); setReport(response.data.data); setError(""); }
    catch (e) { setError(getErrorMessage(e)); notify(getErrorMessage(e), "error"); }
    finally { setLoading(false); }
  }, [month, year, notify]);
  useEffect(() => { load(); }, [load]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const response = await transactionsApi.exportCsv();
      const url = URL.createObjectURL(new Blob([response.data], { type: "text/csv;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "spendwise-transactions.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      notify("Transaction CSV exported.");
    } catch (e) { notify(getErrorMessage(e), "error"); }
    finally { setExporting(false); }
  };

  return (
    <div className="animate-rise-in">
      <PageHeading eyebrow="Your monthly snapshot" title="Reports" description="A clear breakdown of your income, expenses, and savings." action={<PrimaryButton onClick={exportCsv} disabled={exporting}><Download size={16} />{exporting ? "Preparing..." : "Export CSV"}</PrimaryButton>} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e6ede7] bg-[#eff6f0] px-4 py-3"><div className="flex items-center gap-2 text-xs font-semibold text-[#567060]"><FileSpreadsheet size={16} /> Monthly report</div><div className="flex gap-2"><select aria-label="Report month" className="field w-auto bg-white" value={month} onChange={(e) => setMonth(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date(2020, i, 1))}</option>)}</select><select aria-label="Report year" className="field w-auto bg-white" value={year} onChange={(e) => setYear(Number(e.target.value))}>{Array.from({ length: 6 }, (_, i) => today.getFullYear() - i).map((item) => <option key={item}>{item}</option>)}</select></div></div>
      {loading ? <LoadingState label="Building your monthly report..." /> : error ? <ErrorState message={error} onRetry={load} /> : <>
        <div className="mb-5"><p className="mb-3 text-xs font-semibold text-[#65736a]">{monthLabel(month, year)}</p><div className="grid gap-4 sm:grid-cols-3">
          {[{ title: "Total income", value: report.income, count: report.incomeCount, icon: TrendingUp, color: "bg-[#eaf4ed] text-[#32815d]" }, { title: "Total expenses", value: report.expenses, count: report.expenseCount, icon: TrendingDown, color: "bg-[#fbf2e8] text-[#bd8050]" }, { title: "Net savings", value: report.savings, count: null, icon: FileSpreadsheet, color: "bg-[#edf2f8] text-[#587ca0]" }].map(({ title, value, count, icon: Icon, color }) => <div key={title} className="card p-5"><div className="flex items-center justify-between"><span className="text-xs font-medium text-muted">{title}</span><span className={`grid h-9 w-9 place-items-center rounded-xl ${color}`}><Icon size={17} /></span></div><p className={`mt-4 text-2xl font-bold ${title === "Net savings" && value < 0 ? "text-red-600" : "text-ink"}`}>{money(value)}</p><p className="mt-1 text-[11px] text-muted">{count == null ? "Income less expenses" : `${count} transaction${count === 1 ? "" : "s"}`}</p></div>)}
        </div></div>
        <section className="card overflow-hidden"><div className="border-b border-[#edf1ed] px-5 py-5 sm:px-6"><h2 className="text-sm font-bold text-ink">Category spending</h2><p className="mt-1 text-xs text-muted">Where your money went in {monthLabel(month, year)}</p></div>{report.categoryExpenses.length ? <><div className="divide-y divide-[#eff2ef]">{report.categoryExpenses.map((item, index) => { const share = report.expenses ? (item.value / report.expenses) * 100 : 0; return <div key={item.name} className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-4 sm:grid-cols-[1.2fr_2fr_auto] sm:px-6"><div className="flex items-center gap-2.5"><i className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} /><span className="text-sm font-semibold text-[#45544b]">{item.name}</span><span className="hidden text-[11px] text-muted sm:inline">{item.count} transaction{item.count === 1 ? "" : "s"}</span></div><div className="hidden h-2 overflow-hidden rounded-full bg-[#edf1ed] sm:block"><div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: colors[index % colors.length] }} /></div><div className="text-right"><p className="text-sm font-bold text-ink">{money(item.value)}</p><p className="text-[10px] text-muted">{share.toFixed(1)}% of expenses</p></div></div>; })}</div><div className="flex justify-between border-t border-[#edf1ed] bg-[#fafcfb] px-5 py-4 text-sm sm:px-6"><span className="font-semibold text-[#45544b]">Total expenses</span><strong className="text-ink">{money(report.expenses)}</strong></div></> : <EmptyState title="No expenses for this month" description="Once you record an expense, your category report will show a breakdown here." />}</section>
        <p className="mt-4 text-center text-[11px] text-muted">CSV export includes all transactions currently recorded in SpendWise.</p>
      </>}
    </div>
  );
}

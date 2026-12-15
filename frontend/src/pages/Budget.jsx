import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, PencilLine, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { budgetApi, getErrorMessage, goalsApi } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { compactMoney, money, monthLabel } from "../utils/format.js";
import { EmptyState, ErrorState, LoadingState, PageHeading, PrimaryButton, SecondaryButton } from "../components/UI.jsx";
import { Link } from "react-router-dom";

const categories = ["Food", "Shopping", "Transportation", "Education", "Entertainment", "Healthcare", "Bills", "Others"];
const tooltipStyle = { borderRadius: 12, border: "1px solid #e8eee9", boxShadow: "0 6px 24px #17262012", fontSize: 12 };

export default function Budget() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [goalSavingsRequirement, setGoalSavingsRequirement] = useState(0);
  const [goalLoadError, setGoalLoadError] = useState("");
  const [form, setForm] = useState({ monthlyIncome: "", monthlyLimit: "", categoryLimits: {} });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const notify = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [current, previous] = await Promise.all([budgetApi.get(month, year), budgetApi.history()]);
      const budget = current.data.data;
      setData(budget);
      setHistory(previous.data.data);
      try {
        const { data: goals } = await goalsApi.list();
        setGoalSavingsRequirement(goals.insights.totalMonthlySavingsRequirement);
        setGoalLoadError("");
      } catch (goalError) {
        setGoalLoadError(getErrorMessage(goalError));
      }
      setForm({
        monthlyIncome: budget.monthlyIncome ? String(budget.monthlyIncome) : "",
        monthlyLimit: budget.monthlyLimit ? String(budget.monthlyLimit) : "",
        categoryLimits: Object.fromEntries(Object.entries(budget.categoryLimits || {}).map(([key, value]) => [key, String(value)])),
      });
      setEditing(!budget._id);
      setError("");
    } catch (e) {
      setError(getErrorMessage(e));
      notify(getErrorMessage(e), "error");
    } finally { setLoading(false); }
  }, [month, year, notify]);
  useEffect(() => { load(); }, [load]);

  const save = async (event) => {
    event.preventDefault();
    const monthlyLimit = Number(form.monthlyLimit);
    const monthlyIncome = form.monthlyIncome === "" ? 0 : Number(form.monthlyIncome);
    const categoryLimits = Object.fromEntries(
      Object.entries(form.categoryLimits)
        .filter(([, value]) => value !== "")
        .map(([category, value]) => [category, Number(value)]),
    );
    if (!Number.isFinite(monthlyLimit) || monthlyLimit <= 0 || !Number.isFinite(monthlyIncome) || monthlyIncome < 0) {
      notify("Enter a spending limit greater than zero and a valid monthly income.", "error");
      return;
    }
    if (Object.values(categoryLimits).some((amount) => !Number.isFinite(amount) || amount < 0)) {
      notify("Category allocations must be zero or greater.", "error");
      return;
    }
    const payload = { month, year, monthlyIncome, monthlyLimit, categoryLimits };
    setSaving(true);
    try {
      if (data?._id) await budgetApi.update(data._id, payload);
      else await budgetApi.create(payload);
      notify(data?._id ? "Budget updated." : "Budget created.");
      setEditing(false);
      await load();
    } catch (e) { notify(getErrorMessage(e), "error"); }
    finally { setSaving(false); }
  };

  const remove = async () => {
    if (!data?._id || !window.confirm(`Delete the ${monthLabel(month, year)} budget? This cannot be undone.`)) return;
    try {
      await budgetApi.remove(data._id);
      notify("Budget deleted.");
      await load();
    } catch (e) { notify(getErrorMessage(e), "error"); }
  };

  if (loading) return <LoadingState label="Loading your budget..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const alertTone = data.alertLevel === "exceeded"
    ? "border-red-100 bg-red-50 text-red-800"
    : data.alertLevel === "critical"
      ? "border-orange-100 bg-orange-50 text-orange-800"
      : data.alertLevel === "warning"
        ? "border-amber-100 bg-amber-50 text-amber-800"
        : "border-[#e6ede7] bg-[#eff6f0] text-[#567060]";
  const chartHistory = [...history].slice(0, 6).reverse().map((item) => ({
    ...item,
    label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" })
      .format(new Date(Date.UTC(item.year, item.month - 1, 1))),
  }));
  const incomeAfterPlanAndGoals = data.monthlyIncome > 0
    ? data.monthlyIncome - data.monthlyLimit - goalSavingsRequirement
    : null;
  const incomeAfterActualExpensesAndGoals = data.monthlyIncome > 0
    ? data.monthlyIncome - data.spent - goalSavingsRequirement
    : null;

  return (
    <div className="animate-rise-in">
      <PageHeading eyebrow="Plan with intention" title="Smart budget planner" description="Set a monthly income, spending limit, and category targets." action={<div className="flex gap-2"><select aria-label="Budget month" className="field w-auto" value={month} onChange={(e) => setMonth(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Intl.DateTimeFormat("en-US", { month: "short" }).format(new Date(2020, i, 1))}</option>)}</select><select aria-label="Budget year" className="field w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>{Array.from({ length: 6 }, (_, i) => now.getFullYear() - i).map((item) => <option key={item}>{item}</option>)}</select></div>} />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="card p-5"><p className="text-xs font-medium text-muted">Monthly income</p><p className="mt-3 text-2xl font-bold text-ink">{money(data.monthlyIncome)}</p><p className="mt-1 text-[11px] text-muted">Your planned income</p></div>
        <div className="card p-5"><p className="text-xs font-medium text-muted">Spending limit</p><p className="mt-3 text-2xl font-bold text-ink">{data.monthlyLimit ? money(data.monthlyLimit) : "Not set"}</p><p className="mt-1 text-[11px] text-muted">{monthLabel(month, year)}</p></div>
        <div className="card p-5"><p className="text-xs font-medium text-muted">Actual expenses</p><p className="mt-3 text-2xl font-bold text-ink">{money(data.spent)}</p><p className="mt-1 text-[11px] text-muted">Calculated from transactions</p></div>
        <div className="card p-5"><p className="text-xs font-medium text-muted">Remaining budget</p><p className={`mt-3 text-2xl font-bold ${data.remaining < 0 ? "text-red-600" : "text-ink"}`}>{data.monthlyLimit ? money(data.remaining) : "—"}</p><p className="mt-1 text-[11px] text-muted">{data.remaining < 0 ? "Over your spending limit" : "Available within your limit"}</p></div>
        <div className="card p-5"><p className="text-xs font-medium text-muted">Savings estimate</p><p className={`mt-3 text-2xl font-bold ${data.savings < 0 ? "text-red-600" : "text-ink"}`}>{money(data.savings)}</p><p className="mt-1 text-[11px] text-muted">Planned income less actual expenses</p></div>
      </div>

      <section className="card mb-5 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-sm font-bold text-ink">Financial goals alongside your budget</h2><p className="mt-1 text-xs text-muted">Plan your monthly goal contributions without counting them as transaction expenses.</p></div>
          <Link to="/goals" className="text-xs font-semibold text-leaf hover:text-forest">View financial goals →</Link>
        </div>
        {goalLoadError ? <p role="alert" className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Could not load goal savings requirements: {goalLoadError}</p> : <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-[#f7faf7] p-4"><p className="text-[11px] text-muted">Monthly goal savings requirement</p><p className="mt-2 text-lg font-bold text-forest">{money(goalSavingsRequirement)}</p><p className="mt-1 text-[10px] text-muted">Combined requirement for your open goals</p></div>
          <div className="rounded-xl bg-[#f7faf7] p-4"><p className="text-[11px] text-muted">Income after planned spending + goals</p><p className={`mt-2 text-lg font-bold ${incomeAfterPlanAndGoals != null && incomeAfterPlanAndGoals < 0 ? "text-red-600" : "text-ink"}`}>{incomeAfterPlanAndGoals == null ? "Set monthly income" : money(incomeAfterPlanAndGoals)}</p><p className="mt-1 text-[10px] text-muted">Income − spending limit − goal requirement</p></div>
          <div className="rounded-xl bg-[#f7faf7] p-4"><p className="text-[11px] text-muted">Income after actual spending + goals</p><p className={`mt-2 text-lg font-bold ${incomeAfterActualExpensesAndGoals != null && incomeAfterActualExpensesAndGoals < 0 ? "text-red-600" : "text-ink"}`}>{incomeAfterActualExpensesAndGoals == null ? "Set monthly income" : money(incomeAfterActualExpensesAndGoals)}</p><p className="mt-1 text-[10px] text-muted">Income − actual expenses − goal requirement</p></div>
        </div>}
      </section>

      <div className="mb-5 grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <section className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-sm font-bold text-ink">Budget utilization</h2><p className="mt-1 text-xs text-muted">Your actual spending compared with the monthly limit</p></div>{data.monthlyLimit > 0 && <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${data.alertLevel === "exceeded" ? "bg-red-50 text-red-700" : data.alertLevel === "critical" ? "bg-orange-50 text-orange-700" : data.alertLevel === "warning" ? "bg-amber-50 text-amber-700" : "bg-[#eaf4ed] text-[#32815d]"}`}>{data.utilization.toFixed(0)}% used</span>}</div>
          {data.monthlyLimit > 0 ? <><div className="mt-7 h-3 w-full overflow-hidden rounded-full bg-[#edf1ed]"><div className={`h-full rounded-full transition-all duration-500 ${data.alertLevel === "exceeded" ? "bg-red-500" : data.alertLevel === "critical" ? "bg-orange-400" : data.alertLevel === "warning" ? "bg-amber-400" : "bg-[#438a62]"}`} style={{ width: `${Math.min(data.utilization, 100)}%` }} /></div><div className="mt-2 flex justify-between text-[11px] text-muted"><span>{money(0)}</span><span>{money(data.monthlyLimit)}</span></div><div role={data.alertLevel === "normal" ? "status" : "alert"} className={`mt-5 flex items-start gap-3 rounded-xl border p-4 text-sm ${alertTone}`}>{data.alertLevel === "normal" ? <CheckCircle2 size={18} className="mt-0.5 flex-none" /> : <AlertTriangle size={18} className="mt-0.5 flex-none" />}<span>{data.alertLevel === "exceeded" ? <><strong>Budget exceeded.</strong> You’re {money(Math.abs(data.remaining))} over your spending limit.</> : data.alertLevel === "critical" ? <><strong>High spending alert.</strong> You’ve used at least 90% of this month’s limit.</> : data.alertLevel === "warning" ? <><strong>Budget warning.</strong> You’ve used at least 75% of this month’s limit.</> : "You’re within your planned budget."}</span></div></> : <EmptyState title="Set a monthly spending limit" description={`Create a budget for ${monthLabel(month, year)} to track utilization and alerts.`} />}
        </section>

        <section className="card p-5 sm:p-6">
          <div className="mb-4"><h2 className="text-sm font-bold text-ink">Category-wise spending</h2><p className="mt-1 text-xs text-muted">Actual expenses and your category targets</p></div>
          {data.categoryExpenses.some((item) => item.spent || item.limit) ? <div className="h-[280px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.categoryExpenses.filter((item) => item.spent || item.limit)} margin={{ top: 5, right: 4, left: -18, bottom: 24 }}><CartesianGrid vertical={false} stroke="#edf1ed" /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: "#829087" }} angle={-20} textAnchor="end" interval={0} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#98a49c" }} tickFormatter={compactMoney} /><Tooltip formatter={(value) => money(value)} contentStyle={tooltipStyle} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /><Bar dataKey="limit" name="Planned" fill="#8db99a" radius={[4, 4, 0, 0]} maxBarSize={24} /><Bar dataKey="spent" name="Spent" fill="#d0a66f" radius={[4, 4, 0, 0]} maxBarSize={24} /></BarChart></ResponsiveContainer></div> : <EmptyState title="No category activity yet" description="Set category targets and record expenses to see your breakdown." />}
          {data.categoryExpenses.some((item) => item.spent || item.limit) && <div className="mt-3 space-y-3 border-t border-[#edf1ed] pt-4">{data.categoryExpenses.filter((item) => item.spent || item.limit).map((item) => <div key={item.name}><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="font-medium text-[#526158]">{item.name}</span><span className={`text-right ${item.exceeded ? "font-bold text-red-600" : "text-muted"}`}>{money(item.spent)}{item.limit > 0 ? ` / ${money(item.limit)}` : " spent · no target"}{item.exceeded ? " · over limit" : ""}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#edf1ed]"><div className={`h-full rounded-full ${item.exceeded ? "bg-red-500" : "bg-[#438a62]"}`} style={{ width: `${item.limit ? Math.min(item.utilization, 100) : 0}%` }} /></div></div>)}</div>}
        </section>
      </div>

      <section className="card mb-5 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-bold text-ink">{data._id ? "Manage this month’s plan" : "Create a monthly plan"}</h2><p className="mt-1 text-xs text-muted">Transactions automatically update your actual spending.</p></div>{data._id && !editing && <div className="flex gap-2"><SecondaryButton onClick={() => setEditing(true)}><PencilLine size={15} /> Edit</SecondaryButton><SecondaryButton className="text-red-600 hover:bg-red-50" onClick={remove}><Trash2 size={15} /> Delete</SecondaryButton></div>}</div>
        {editing ? <form onSubmit={save} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="monthlyIncome">Monthly income (INR)</label><input id="monthlyIncome" className="field" type="number" step="0.01" min="0" placeholder="0.00" value={form.monthlyIncome} onChange={(e) => setForm((value) => ({ ...value, monthlyIncome: e.target.value }))} /></div>
            <div><label className="label" htmlFor="monthlyLimit">Monthly spending limit (INR)</label><input id="monthlyLimit" className="field" type="number" step="0.01" min="0.01" placeholder="50,000.00" value={form.monthlyLimit} onChange={(e) => setForm((value) => ({ ...value, monthlyLimit: e.target.value }))} required /></div>
          </div>
          <div><h3 className="mb-1 text-xs font-semibold text-[#53635a]">Category limits (optional)</h3><p className="mb-3 text-[11px] text-muted">Leave a field empty if you don’t want to set a target for that category.</p><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{categories.map((category) => <div key={category}><label className="label" htmlFor={`limit-${category}`}>{category}</label><div className="relative"><span className="absolute left-3 top-2.5 text-sm text-muted">₹</span><input id={`limit-${category}`} aria-label={`${category} monthly limit`} className="field pl-7" type="number" min="0" step="0.01" placeholder="No limit" value={form.categoryLimits[category] || ""} onChange={(e) => setForm((value) => ({ ...value, categoryLimits: { ...value.categoryLimits, [category]: e.target.value } }))} /></div></div>)}</div></div>
          <div className="flex flex-wrap gap-2"><PrimaryButton disabled={saving}>{saving ? "Saving..." : data._id ? "Save changes" : "Create budget"}</PrimaryButton>{data._id && <SecondaryButton type="button" onClick={() => { setEditing(false); setForm({ monthlyIncome: String(data.monthlyIncome || ""), monthlyLimit: String(data.monthlyLimit), categoryLimits: Object.fromEntries(Object.entries(data.categoryLimits || {}).map(([key, value]) => [key, String(value)])) }); }}>Cancel</SecondaryButton>}</div>
        </form> : <p className="text-sm text-[#66746b]">Your monthly plan is set for {monthLabel(month, year)}. Use Edit to adjust income or category allocations.</p>}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-[#edf1ed] px-5 py-5 sm:px-6"><h2 className="text-sm font-bold text-ink">Budget history</h2><p className="mt-1 text-xs text-muted">Monthly expenses, savings, and highest spending category</p></div>
        {chartHistory.length > 0 && <div className="grid gap-5 p-5 sm:p-6 xl:grid-cols-2">
          <div><h3 className="mb-3 text-xs font-semibold text-[#53635a]">Monthly budget vs. actual expenses</h3><div className="h-[230px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartHistory} margin={{ top: 5, right: 5, left: -18, bottom: 0 }}><CartesianGrid vertical={false} stroke="#edf1ed" /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#829087" }} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: "#98a49c" }} tickFormatter={compactMoney} /><Tooltip formatter={(value) => money(value)} contentStyle={tooltipStyle} /><Legend iconType="circle" wrapperStyle={{ fontSize: 10 }} /><Bar dataKey="monthlyLimit" name="Budget" fill="#8db99a" radius={[4, 4, 0, 0]} maxBarSize={28} /><Bar dataKey="spent" name="Actual" fill="#d0a66f" radius={[4, 4, 0, 0]} maxBarSize={28} /></BarChart></ResponsiveContainer></div></div>
          <div><h3 className="mb-3 text-xs font-semibold text-[#53635a]">Savings trend</h3><div className="h-[230px]"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartHistory} margin={{ top: 5, right: 5, left: -18, bottom: 0 }}><CartesianGrid vertical={false} stroke="#edf1ed" /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#829087" }} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: "#98a49c" }} tickFormatter={compactMoney} /><Tooltip formatter={(value) => money(value)} contentStyle={tooltipStyle} /><Line type="monotone" dataKey="savings" name="Savings" stroke="#397e5d" strokeWidth={2.5} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div></div>
        </div>}
        {history.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left"><thead><tr className="border-b border-[#edf1ed] text-[10px] font-bold uppercase tracking-[.12em] text-[#89958d]"><th className="px-5 py-3">Month</th><th className="px-4 py-3 text-right">Budget</th><th className="px-4 py-3 text-right">Spent</th><th className="px-4 py-3 text-right">Savings</th><th className="px-5 py-3 text-right">Top category</th></tr></thead><tbody>{history.map((item) => <tr key={item._id} className="table-row"><td className="px-5 py-3.5 text-sm font-semibold text-ink">{monthLabel(item.month, item.year)}</td><td className="px-4 py-3.5 text-right text-xs text-[#637168]">{money(item.monthlyLimit)}</td><td className="px-4 py-3.5 text-right text-xs text-[#637168]">{money(item.spent)}</td><td className={`px-4 py-3.5 text-right text-xs font-semibold ${item.savings < 0 ? "text-red-600" : "text-[#32815d]"}`}>{money(item.savings)}</td><td className="px-5 py-3.5 text-right text-xs text-[#637168]">{item.highestSpendingCategory?.name || "—"}</td></tr>)}</tbody></table></div> : <EmptyState title="No budget history yet" description="Create a monthly budget to start building your history and savings trends." />}
      </section>
    </div>
  );
}

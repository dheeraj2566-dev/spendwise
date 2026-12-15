import { useCallback, useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from "recharts";
import { TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { dashboardApi, getErrorMessage } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { compactMoney, money } from "../utils/format.js";
import { EmptyState, ErrorState, LoadingState, PageHeading } from "../components/UI.jsx";

const colors = ["#397e5d", "#8db99a", "#d0a66f", "#718da8", "#a886bd", "#d08b82", "#c5bd82", "#91aaa2"];
const tooltipStyle = { borderRadius: 12, border: "1px solid #e8eee9", boxShadow: "0 6px 24px #17262012", fontSize: 12 };

function Insight({ icon: Icon, label, value, detail, color }) {
  return <div className="card flex items-start gap-3 p-4"><span className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}><Icon size={18} /></span><div><p className="text-[11px] font-medium text-muted">{label}</p><p className="mt-1 text-lg font-bold text-ink">{value}</p><p className="mt-0.5 text-[10px] text-muted">{detail}</p></div></div>;
}

export default function Analytics() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const notify = useToast();
  const load = useCallback(async () => {
    setLoading(true);
    try { const response = await dashboardApi.analytics(year); setData(response.data.data); setError(""); }
    catch (e) { setError(getErrorMessage(e)); notify(getErrorMessage(e), "error"); }
    finally { setLoading(false); }
  }, [year, notify]);
  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingState label="Preparing your analytics..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const hasData = data.monthlyTrend.some((item) => item.income || item.expenses);
  return (
    <div className="animate-rise-in">
      <PageHeading eyebrow="Patterns & insights" title="Analytics" description="Understand your habits and see where your money goes." action={<select aria-label="Analytics year" className="field w-auto min-w-[120px]" value={year} onChange={(event) => setYear(Number(event.target.value))}>{Array.from({ length: 6 }, (_, index) => new Date().getFullYear() - index).map((item) => <option key={item} value={item}>{item}</option>)}</select>} />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Insight icon={TrendingDown} label="Highest spending category" value={data.highestSpendingCategory?.name || "—"} detail={data.highestSpendingCategory ? `${money(data.highestSpendingCategory.value)} spent this year` : "Add expenses to see your top category"} color="bg-[#fbf2e8] text-[#bd8050]" />
        <Insight icon={Wallet} label="Average monthly expenses" value={money(data.averageMonthlyExpenses)} detail="Across months with spending" color="bg-[#eaf4ed] text-[#32815d]" />
        <Insight icon={TrendingUp} label="Year-to-date savings" value={money(data.monthlyTrend.reduce((sum, item) => sum + item.savings, 0))} detail={`Income less expenses in ${year}`} color="bg-[#edf2f8] text-[#587ca0]" />
      </div>
      <div className="mb-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section className="card p-5 sm:p-6"><div className="mb-5"><h2 className="text-sm font-bold text-ink">Monthly income & expenses</h2><p className="mt-1 text-xs text-muted">A twelve-month view of cash flow</p></div>{hasData ? <div className="h-[300px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.monthlyTrend} margin={{ top: 8, right: 6, left: -18, bottom: 0 }} barGap={5}><CartesianGrid vertical={false} stroke="#edf1ed" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#829087" }} dy={8} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#98a49c" }} tickFormatter={compactMoney} /><Tooltip formatter={(value) => money(value)} contentStyle={tooltipStyle} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} /><Bar dataKey="income" name="Income" fill="#397e5d" radius={[4, 4, 0, 0]} maxBarSize={24} /><Bar dataKey="expenses" name="Expenses" fill="#d0a66f" radius={[4, 4, 0, 0]} maxBarSize={24} /></BarChart></ResponsiveContainer></div> : <EmptyState title="No activity for this year" description="Add transactions to unlock your income and expense patterns." />}</section>
        <section className="card p-5 sm:p-6"><div className="mb-4"><h2 className="text-sm font-bold text-ink">Spending distribution</h2><p className="mt-1 text-xs text-muted">Expenses grouped by category for {year}</p></div>{data.categoryExpenses.length ? <><div className="h-[220px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.categoryExpenses} dataKey="value" nameKey="name" innerRadius={55} outerRadius={88} paddingAngle={3} stroke="none">{data.categoryExpenses.map((item, index) => <Cell key={item.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value) => money(value)} contentStyle={tooltipStyle} /></PieChart></ResponsiveContainer></div><div className="space-y-3">{data.categoryExpenses.map((item, index) => <div key={item.name} className="flex items-center justify-between text-xs"><span className="flex items-center gap-2 text-[#5e6d64]"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />{item.name}</span><span className="font-semibold text-ink">{money(item.value)}</span></div>)}</div></> : <EmptyState title="No category data yet" description="Your category breakdown will appear after you record expenses." />}</section>
      </div>
      <section className="card p-5 sm:p-6"><div className="mb-5"><h2 className="text-sm font-bold text-ink">Savings trend</h2><p className="mt-1 text-xs text-muted">Monthly income after expenses</p></div>{hasData ? <div className="h-[260px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.monthlyTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}><defs><linearGradient id="savingsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#397e5d" stopOpacity={0.2} /><stop offset="95%" stopColor="#397e5d" stopOpacity={0.01} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf1ed" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#829087" }} dy={8} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#98a49c" }} tickFormatter={compactMoney} /><Tooltip formatter={(value) => money(value)} contentStyle={tooltipStyle} /><Area type="monotone" dataKey="savings" name="Savings" stroke="#397e5d" strokeWidth={2.5} fill="url(#savingsFill)" activeDot={{ r: 5 }} /></AreaChart></ResponsiveContainer></div> : <EmptyState title="No savings trend yet" description="Your monthly savings will take shape once you start tracking income and expenses." />}</section>
    </div>
  );
}

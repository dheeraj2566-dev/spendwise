import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Landmark, Plus, Wallet, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Bar, BarChart, Legend } from "recharts";
import { dashboardApi, getErrorMessage } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { compactMoney, money, shortDate } from "../utils/format.js";
import { EmptyState, ErrorState, LoadingState, PageHeading } from "../components/UI.jsx";
import StatCard from "../components/StatCard.jsx";

const palette = ["#397e5d", "#8db99a", "#d0a66f", "#718da8", "#a886bd", "#d08b82", "#c5bd82", "#91aaa2"];
const tooltipStyle = { borderRadius: 12, border: "1px solid #e8ebee", boxShadow: "0 6px 24px #17262012", fontSize: 12 };

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const notify = useToast();
  const load = useCallback(async () => {
    setLoading(true);
    try { const response = await dashboardApi.summary(); setData(response.data.data); setError(""); }
    catch (e) { setError(getErrorMessage(e)); notify(getErrorMessage(e), "error"); }
    finally { setLoading(false); }
  }, [notify]);
  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="animate-rise-in">
      <PageHeading eyebrow="Your finances at a glance" title="Good to see you." description="Here’s how your money is moving this month." action={<Link to="/transactions/new" className="inline-flex items-center gap-2 rounded-xl border border-[#dfe7e1] bg-white px-3.5 py-2.5 text-sm font-semibold text-forest transition hover:bg-[#f7faf7]"><Plus size={16} /> New transaction</Link>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard title="Remaining balance" amount={data.totalBalance} icon="balance" tone="green" note="All-time income minus expenses" period="All time" />
        <StatCard title="Total income" amount={data.totalIncome} icon="income" tone="blue" period="All time" note="All recorded income" />
        <StatCard title="Total expenses" amount={data.totalExpenses} icon="expenses" tone="amber" period="All time" note="All recorded expenses" />
        <StatCard title="Monthly savings" amount={data.monthlySavings} icon="balance" tone="violet" note="Income less expenses this month" />
        <div className="card p-5"><div className="flex items-start justify-between"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf2f8] text-[#587ca0]"><WalletCards size={19} /></div><span className="text-[10px] font-semibold uppercase tracking-wider text-[#98a49c]">This month</span></div><p className="mt-5 text-xs font-medium text-muted">Budget utilization</p><p className="mt-1 text-[25px] font-bold tracking-tight text-ink">{data.monthlyBudget ? `${data.budgetUtilization.toFixed(0)}%` : "Not set"}</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#edf1ed]"><div className="h-full rounded-full bg-[#438a62]" style={{ width: `${Math.min(data.budgetUtilization, 100)}%` }} /></div><p className="mt-2 text-[11px] text-muted">{data.monthlyBudget ? `of ${money(data.monthlyBudget)} monthly limit` : "Set a limit in Budget Planner"}</p></div>
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Link to="/schemes" className="card group flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#eaf4ed] text-leaf"><Landmark size={21} /></span><span className="min-w-0 flex-1"><strong className="block text-sm text-ink">Government schemes</strong><span className="mt-1 block text-xs text-muted">Explore verified support and application links</span></span><ArrowRight size={17} className="text-leaf transition group-hover:translate-x-1" /></Link>
        <Link to="/budget" className="card group flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#edf2f8] text-[#587ca0]"><WalletCards size={21} /></span><span className="min-w-0 flex-1"><strong className="block text-sm text-ink">Smart budget planner</strong><span className="mt-1 block text-xs text-muted">Plan your month and track category spending</span></span><ArrowRight size={17} className="text-leaf transition group-hover:translate-x-1" /></Link>
      </div>
      <div className="mb-6 grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <section className="card p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-bold text-ink">Income vs. expenses</h2><p className="mt-1 text-xs text-muted">Monthly cash flow over the last 6 months</p></div><div className="flex items-center gap-4 text-[11px] font-medium text-[#68756d]"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#3a805d]" />Income</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#d9a77a]" />Expenses</span></div></div>
          {data.monthlyTrend.some((item) => item.income || item.expenses) ? <div className="h-[270px] w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.monthlyTrend} margin={{ top: 5, right: 6, left: -18, bottom: 0 }} barGap={5}><CartesianGrid vertical={false} stroke="#edf1ed" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#829087" }} dy={9} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#98a49c" }} tickFormatter={compactMoney} /><Tooltip formatter={(value) => money(value)} contentStyle={tooltipStyle} cursor={{ fill: "#f6f8f6" }} /><Bar dataKey="income" name="Income" fill="#3a805d" radius={[5, 5, 0, 0]} maxBarSize={28} /><Bar dataKey="expenses" name="Expenses" fill="#d9a77a" radius={[5, 5, 0, 0]} maxBarSize={28} /></BarChart></ResponsiveContainer></div> : <EmptyState title="Your cash flow will appear here" description="Add a few transactions to see your monthly income and expenses." /> }
        </section>
        <section className="card p-5 sm:p-6">
          <div className="mb-3"><h2 className="text-sm font-bold text-ink">Spending by category</h2><p className="mt-1 text-xs text-muted">This month’s expenses</p></div>
          {data.categoryExpenses.length ? <><div className="relative h-[204px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.categoryExpenses} dataKey="value" nameKey="name" innerRadius={57} outerRadius={86} paddingAngle={3} stroke="none">{data.categoryExpenses.map((entry, index) => <Cell key={entry.name} fill={palette[index % palette.length]} />)}</Pie><Tooltip formatter={(value) => money(value)} contentStyle={tooltipStyle} /></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-[10px] font-medium text-muted">Total spent</span><strong className="mt-1 text-lg text-ink">{money(data.monthlyExpenses)}</strong></div></div><div className="mt-1 space-y-3">{data.categoryExpenses.slice(0, 4).map((item, index) => <div key={item.name} className="flex items-center justify-between text-xs"><span className="flex items-center gap-2 text-[#5e6d64]"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: palette[index % palette.length] }} />{item.name}</span><span className="font-semibold text-ink">{money(item.value)}</span></div>)}</div></> : <EmptyState title="No expenses yet" description="Once you add expenses, you’ll see where your money goes." /> }
        </section>
      </div>
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-5 sm:px-6"><div><h2 className="text-sm font-bold text-ink">Recent transactions</h2><p className="mt-1 text-xs text-muted">Your latest money activity</p></div><Link to="/transactions" className="inline-flex items-center gap-1 text-xs font-semibold text-leaf hover:text-forest">View all <ArrowRight size={14} /></Link></div>
        {data.recentTransactions.length ? <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left"><thead><tr className="border-y border-[#edf1ed] text-[10px] font-bold uppercase tracking-[.12em] text-[#89958d]"><th className="px-6 py-3">Transaction</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Date</th><th className="px-6 py-3 text-right">Amount</th></tr></thead><tbody>{data.recentTransactions.map((item) => <tr key={item._id} className="table-row"><td className="px-6 py-3.5"><p className="text-[13px] font-semibold text-ink">{item.title}</p><p className="mt-0.5 text-[11px] capitalize text-muted">{item.type}</p></td><td className="px-4 py-3.5 text-xs text-[#637168]">{item.type === "income" ? "Income" : item.category}</td><td className="px-4 py-3.5 text-xs text-[#637168]">{shortDate(item.date)}</td><td className={`px-6 py-3.5 text-right text-[13px] font-bold ${item.type === "income" ? "text-[#32815d]" : "text-ink"}`}>{item.type === "income" ? "+" : "−"}{money(item.amount)}</td></tr>)}</tbody></table></div> : <EmptyState title="A fresh start" description="Your recent transactions will appear here once you add them." action={<Link to="/transactions/new" className="inline-flex items-center gap-2 text-sm font-semibold text-leaf"><Plus size={15} />Add your first transaction</Link>} />}
      </section>
      <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#e6ede7] bg-[#eff6f0] px-4 py-3 text-xs text-[#567060]"><Wallet size={16} className="text-leaf" /><span>Every small choice adds up. Keep your spending intentional.</span><ArrowUpRight size={15} className="ml-auto" /></div>
    </div>
  );
}

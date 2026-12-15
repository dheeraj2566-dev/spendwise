import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, CheckCircle2, PencilLine, Plus, Trash2 } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage, goalsApi } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { goalDateLabel } from "../utils/financialGoals.js";
import { dateInputValue, money } from "../utils/format.js";
import { ErrorState, LoadingState, PageHeading, PrimaryButton, SecondaryButton } from "../components/UI.jsx";

const statusLabels = {
  complete: ["Completed", "bg-[#eaf4ed] text-[#32815d]"],
  on_track: ["On track", "bg-[#eaf4ed] text-[#32815d]"],
  behind: ["Falling behind", "bg-amber-50 text-amber-700"],
  overdue: ["Past due", "bg-red-50 text-red-700"],
  not_started: ["Not started", "bg-[#edf2f8] text-[#587ca0]"],
};

function contributionTrend(goal) {
  const entries = [...goal.contributions]
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  if (!entries.length) return [];
  let total = goal.initialSavedAmount || 0;
  return entries.map((item) => {
    total += item.amount;
    return {
      date: goalDateLabel(item.date),
      saved: Math.round((total + Number.EPSILON) * 100) / 100,
    };
  });
}

export default function FinancialGoalDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const [goal, setGoal] = useState(null);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(dateInputValue());
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await goalsApi.get(id);
      setGoal(data.data);
      setError("");
    } catch (e) {
      setError(getErrorMessage(e));
      notify(getErrorMessage(e), "error");
    } finally { setLoading(false); }
  }, [id, notify]);
  useEffect(() => { load(); }, [load]);

  const trend = useMemo(() => goal ? contributionTrend(goal) : [], [goal]);

  const addContribution = async (event) => {
    event.preventDefault();
    const contributionAmount = Number(amount);
    if (!Number.isFinite(contributionAmount) || contributionAmount <= 0 || contributionAmount > goal.remainingAmount) {
      notify("Enter a contribution greater than zero and no more than the remaining amount.", "error");
      return;
    }
    setSaving(true);
    try {
      const { data } = await goalsApi.contribute(id, { amount: contributionAmount, date, description });
      setGoal(data.data);
      setAmount("");
      setDescription("");
      notify("Savings contribution added.");
    } catch (e) { notify(getErrorMessage(e), "error"); }
    finally { setSaving(false); }
  };

  const remove = async () => {
    if (!window.confirm(`Delete “${goal.goalName}” and its contribution history? This cannot be undone.`)) return;
    try {
      await goalsApi.remove(id);
      notify("Financial goal deleted.");
      navigate("/goals", { replace: true });
    } catch (e) { notify(getErrorMessage(e), "error"); }
  };

  if (loading) return <LoadingState label="Loading goal details..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!goal) return <ErrorState message="Financial goal not found." onRetry={load} />;

  const [statusText, statusClass] = statusLabels[goal.status] || statusLabels.on_track;
  const complete = goal.status === "complete";
  const contributionList = [...goal.contributions].sort((a, b) => new Date(b.date) - new Date(a.date));
  const monthProgressTone = goal.monthlySavingsProgress >= 100 ? "bg-[#438a62]" : "bg-[#d0a66f]";

  return (
    <div className="animate-rise-in">
      <PageHeading eyebrow={goal.category} title={goal.goalName} description={goal.description || "A clear plan turns a long-term goal into monthly steps."} action={<div className="flex gap-2"><SecondaryButton onClick={() => navigate("/goals")}><ArrowLeft size={15} /> Goals</SecondaryButton><Link to={`/goals/${goal._id}/edit`} className="inline-flex items-center gap-2 rounded-xl border border-[#dfe7e1] bg-white px-4 py-2.5 text-sm font-semibold text-[#405148] transition hover:bg-[#f7faf7]"><PencilLine size={15} /> Edit</Link><SecondaryButton className="text-red-600 hover:bg-red-50" onClick={remove}><Trash2 size={15} /> Delete</SecondaryButton></div>} />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5"><p className="text-xs text-muted">Target amount</p><p className="mt-3 text-2xl font-bold text-ink">{money(goal.targetAmount)}</p><p className="mt-1 text-[11px] text-muted">Priority: {goal.priority}</p></div>
        <div className="card p-5"><p className="text-xs text-muted">Saved so far</p><p className="mt-3 text-2xl font-bold text-ink">{money(goal.savedAmount)}</p><p className="mt-1 text-[11px] text-muted">{goal.progressPercentage.toFixed(1)}% of target</p></div>
        <div className="card p-5"><p className="text-xs text-muted">Amount remaining</p><p className="mt-3 text-2xl font-bold text-ink">{money(goal.remainingAmount)}</p><p className="mt-1 text-[11px] text-muted">{goal.remainingMonths} months remaining</p></div>
        <div className="card p-5"><p className="text-xs text-muted">Required each month</p><p className="mt-3 text-2xl font-bold text-forest">{goal.monthlySavingsRequired == null ? "Past due" : money(goal.monthlySavingsRequired)}</p><p className="mt-1 text-[11px] text-muted">Target date: {goalDateLabel(goal.targetDate)}</p></div>
      </div>

      <section className="card mb-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-bold text-ink">Savings progress</h2><p className="mt-1 text-xs text-muted">Started {goalDateLabel(goal.startDate)} · Target {goalDateLabel(goal.targetDate)}</p></div><span className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusClass}`}>{statusText}</span></div>
        <div className="mt-6 flex items-end justify-between gap-3"><span className="text-sm font-semibold text-ink">{money(goal.savedAmount)} saved</span><span className="text-xs text-muted">{money(goal.targetAmount)} target</span></div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-[#edf1ed]"><div className={`h-full rounded-full transition-all ${complete ? "bg-[#438a62]" : goal.status === "behind" || goal.status === "overdue" ? "bg-amber-400" : "bg-[#438a62]"}`} style={{ width: `${goal.progressPercentage}%` }} /></div>
        <div className="mt-2 flex justify-between text-[11px] text-muted"><span>{goal.progressPercentage.toFixed(1)}% complete</span><span>{money(goal.remainingAmount)} to go</span></div>
        <div className="mt-6 rounded-xl bg-[#f7faf7] p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold text-ink">This month’s savings progress</p><p className="mt-1 text-[11px] text-muted">{money(goal.currentMonthContributions)} contributed of {goal.monthlySavingsRequired == null ? "no monthly target" : `${money(goal.monthlySavingsRequired)} required`}</p></div><strong className="text-sm text-forest">{goal.monthlySavingsProgress.toFixed(0)}%</strong></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white"><div className={`h-full rounded-full ${monthProgressTone}`} style={{ width: `${Math.min(goal.monthlySavingsProgress, 100)}%` }} /></div></div>
        <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2"><p className="text-muted">Estimated completion: <strong className="text-ink">{goal.estimatedCompletionDate ? goalDateLabel(goal.estimatedCompletionDate) : complete ? "Completed" : "Add contributions to estimate"}</strong></p><p className="text-muted">Current status: <strong className="text-ink">{statusText}</strong></p></div>
      </section>

      {!complete && goal.status === "not_started" && <div className="mb-5 rounded-xl border border-[#dfe7e1] bg-[#f7faf7] p-4 text-sm text-[#526158]">You can start recording contributions from {goalDateLabel(goal.startDate)}.</div>}

      {!complete && goal.status !== "not_started" && <section className="card mb-5 p-5 sm:p-6">
        <div className="mb-4"><h2 className="text-sm font-bold text-ink">Add a savings contribution</h2><p className="mt-1 text-xs text-muted">Record money you have already set aside. This does not initiate a bank transfer.</p></div>
        <form onSubmit={addContribution} className="grid gap-3 sm:grid-cols-[1fr_180px_1.4fr_auto] sm:items-end">
          <div><label className="label" htmlFor="contributionAmount">Amount (INR)</label><div className="relative"><span className="absolute left-3.5 top-2.5 text-sm text-muted">₹</span><input id="contributionAmount" className="field pl-8" type="number" min="0.01" max={goal.remainingAmount} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required /></div></div>
          <div><label className="label" htmlFor="contributionDate">Date</label><div className="relative"><CalendarDays size={15} className="pointer-events-none absolute left-3.5 top-3 text-muted" /><input id="contributionDate" className="field pl-9" type="date" min={new Date(goal.startDate).toISOString().slice(0, 10)} max={dateInputValue()} value={date} onChange={(event) => setDate(event.target.value)} required /></div></div>
          <div><label className="label" htmlFor="contributionDescription">Description (optional)</label><input id="contributionDescription" className="field" maxLength="300" placeholder="e.g. Monthly savings" value={description} onChange={(event) => setDescription(event.target.value)} /></div>
          <PrimaryButton disabled={saving}><Plus size={15} />{saving ? "Adding..." : "Add savings"}</PrimaryButton>
        </form>
      </section>}

      <div className="grid gap-5 xl:grid-cols-[1.15fr_1fr]">
        <section className="card overflow-hidden">
          <div className="border-b border-[#edf1ed] px-5 py-5"><h2 className="text-sm font-bold text-ink">Contribution history</h2><p className="mt-1 text-xs text-muted">Manually recorded goal savings</p></div>
          {contributionList.length ? <div className="overflow-x-auto"><table className="w-full min-w-[440px] text-left"><thead><tr className="border-b border-[#edf1ed] text-[10px] font-bold uppercase tracking-[.12em] text-[#89958d]"><th className="px-5 py-3">Date</th><th className="px-4 py-3">Description</th><th className="px-5 py-3 text-right">Amount</th></tr></thead><tbody>{contributionList.map((item) => <tr key={item._id} className="table-row"><td className="whitespace-nowrap px-5 py-3.5 text-xs text-[#637168]">{goalDateLabel(item.date)}</td><td className="px-4 py-3.5 text-xs text-[#637168]">{item.description || "Savings contribution"}</td><td className="whitespace-nowrap px-5 py-3.5 text-right text-sm font-bold text-[#32815d]">+{money(item.amount)}</td></tr>)}</tbody></table><div className="flex justify-between border-t border-[#edf1ed] bg-[#fafcfb] px-5 py-4 text-sm"><span className="font-semibold text-[#45544b]">Total contributions</span><strong className="text-ink">{money(goal.contributionTotal)}</strong></div></div> : <div className="flex min-h-[180px] flex-col items-center justify-center px-6 text-center"><CheckCircle2 size={22} className="text-leaf" /><p className="mt-2 text-sm font-semibold text-ink">No contributions yet</p><p className="mt-1 text-xs text-muted">Your starting savings amount is {money(goal.initialSavedAmount)}. Add contributions as you save.</p></div>}
        </section>
        <section className="card p-5 sm:p-6">
          <div className="mb-4"><h2 className="text-sm font-bold text-ink">Savings growth</h2><p className="mt-1 text-xs text-muted">Saved balance after each contribution</p></div>
          {trend.length ? <div className="h-[270px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}><defs><linearGradient id="goalSavingsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#397e5d" stopOpacity={0.2} /><stop offset="95%" stopColor="#397e5d" stopOpacity={0.01} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf1ed" /><XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: "#829087" }} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#98a49c" }} tickFormatter={(value) => `₹${value}`} /><Tooltip formatter={(value) => money(value)} contentStyle={{ borderRadius: 12, border: "1px solid #e8eee9", fontSize: 12 }} /><Area type="monotone" dataKey="saved" name="Saved" stroke="#397e5d" strokeWidth={2.5} fill="url(#goalSavingsFill)" activeDot={{ r: 5 }} /></AreaChart></ResponsiveContainer></div> : <div className="flex h-[200px] items-center justify-center text-center text-xs text-muted">Add contributions to see your savings trend.</div>}
        </section>
      </div>
    </div>
  );
}

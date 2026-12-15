import { useCallback, useEffect, useState } from "react";
import { ArrowRight, CalendarClock, CircleAlert, Plus, Target, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { goalsApi, getErrorMessage } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { goalDateLabel } from "../utils/financialGoals.js";
import { money } from "../utils/format.js";
import { EmptyState, ErrorState, LoadingState, PageHeading } from "../components/UI.jsx";

const statusLabels = {
  complete: ["Completed", "bg-[#eaf4ed] text-[#32815d]"],
  on_track: ["On track", "bg-[#eaf4ed] text-[#32815d]"],
  behind: ["Falling behind", "bg-amber-50 text-amber-700"],
  overdue: ["Past due", "bg-red-50 text-red-700"],
  not_started: ["Not started", "bg-[#edf2f8] text-[#587ca0]"],
};

const priorityColors = {
  High: "bg-red-50 text-red-700",
  Medium: "bg-amber-50 text-amber-700",
  Low: "bg-[#edf2f8] text-[#587ca0]",
};

export default function FinancialGoals() {
  const [goals, setGoals] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const notify = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await goalsApi.list();
      setGoals(data.data);
      setInsights(data.insights);
      setError("");
    } catch (e) {
      setError(getErrorMessage(e));
      notify(getErrorMessage(e), "error");
    } finally { setLoading(false); }
  }, [notify]);
  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingState label="Loading your financial goals..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="animate-rise-in">
      <PageHeading eyebrow="Make the future feel closer" title="Financial goals" description="Plan for the milestones that matter and track your savings progress." action={<Link to="/goals/new" className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#205b47]"><Plus size={16} /> Create a goal</Link>} />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5"><div className="flex items-center gap-2 text-xs font-medium text-muted"><Target size={16} className="text-leaf" /> Total saved toward goals</div><p className="mt-4 text-2xl font-bold text-ink">{money(insights.totalSaved)}</p><p className="mt-1 text-[11px] text-muted">Across {goals.length} active goal{goals.length === 1 ? "" : "s"}</p></div>
        <div className="card p-5"><div className="flex items-center gap-2 text-xs font-medium text-muted"><TrendingUp size={16} className="text-[#587ca0]" /> Monthly savings needed</div><p className="mt-4 text-2xl font-bold text-ink">{money(insights.totalMonthlySavingsRequirement)}</p><p className="mt-1 text-[11px] text-muted">Combined requirement for open goals</p></div>
        <div className="card p-5"><div className="flex items-center gap-2 text-xs font-medium text-muted"><CalendarClock size={16} className="text-[#bd8050]" /> Approaching deadlines</div><p className="mt-4 text-2xl font-bold text-ink">{insights.approachingDeadlines}</p><p className="mt-1 text-[11px] text-muted">Due in the next 90 days</p></div>
        <div className="card p-5"><div className="flex items-center gap-2 text-xs font-medium text-muted"><CircleAlert size={16} className="text-red-500" /> Needs attention</div><p className="mt-4 text-2xl font-bold text-ink">{insights.behindGoals}</p><p className="mt-1 text-[11px] text-muted">Behind plan or past due</p></div>
      </div>

      {insights.highestPriorityGoal && <Link to={`/goals/${insights.highestPriorityGoal.id}`} className="mb-5 flex items-center gap-3 rounded-2xl border border-[#dfeae0] bg-[#eff6f0] p-4 transition hover:bg-[#eaf4ed]">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-leaf"><Target size={19} /></span>
        <span className="min-w-0 flex-1"><span className="block text-[10px] font-bold uppercase tracking-wide text-[#718078]">Highest priority · {insights.highestPriorityGoal.priority}</span><strong className="mt-1 block truncate text-sm text-ink">{insights.highestPriorityGoal.goalName}</strong></span><ArrowRight size={17} className="text-leaf" />
      </Link>}

      {goals.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {goals.map((goal) => {
          const [statusText, statusClass] = statusLabels[goal.status] || statusLabels.on_track;
          return <Link key={goal._id} to={`/goals/${goal._id}`} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between gap-3"><span className="rounded-full bg-mint px-2.5 py-1 text-[10px] font-semibold text-forest">{goal.category}</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${priorityColors[goal.priority]}`}>{goal.priority} priority</span></div>
            <div className="mt-4 flex items-start justify-between gap-3"><h2 className="text-base font-bold text-ink">{goal.goalName}</h2><span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClass}`}>{statusText}</span></div>
            <div className="mt-4 flex items-baseline justify-between gap-2"><span className="text-xs text-muted">Saved <strong className="text-ink">{money(goal.savedAmount)}</strong></span><span className="text-xs text-muted">Target <strong className="text-ink">{money(goal.targetAmount)}</strong></span></div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#edf1ed]"><div className={`h-full rounded-full ${goal.status === "overdue" ? "bg-red-500" : goal.status === "behind" ? "bg-amber-400" : "bg-[#438a62]"}`} style={{ width: `${goal.progressPercentage}%` }} /></div>
            <div className="mt-1 flex justify-between text-[10px] text-muted"><span>{goal.progressPercentage.toFixed(1)}% complete</span><span>{money(goal.remainingAmount)} remaining</span></div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#edf1ed] pt-4"><div><p className="text-[10px] text-muted">Monthly savings</p><p className="mt-1 text-sm font-bold text-ink">{goal.monthlySavingsRequired == null ? "Past due" : money(goal.monthlySavingsRequired)}</p></div><div><p className="text-[10px] text-muted">Target date</p><p className="mt-1 text-sm font-semibold text-ink">{goalDateLabel(goal.targetDate)}</p></div></div>
            <p className="mt-3 text-[11px] text-muted">{goal.estimatedCompletionDate ? `Estimated completion: ${goalDateLabel(goal.estimatedCompletionDate)}` : "Add contributions to estimate completion."}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-leaf group-hover:text-forest">View goal details <ArrowRight size={14} /></span>
          </Link>;
        })}
      </div> : <section className="card"><EmptyState title="Give your next milestone a plan" description="Create a goal to calculate a monthly savings target and track contributions over time." action={<Link to="/goals/new" className="inline-flex items-center gap-2 text-sm font-semibold text-leaf"><Plus size={15} />Create your first goal</Link>} /></section>}

      <p className="mt-5 text-center text-[11px] text-muted">Savings contributions are goal records only. SpendWise does not move money or record them as expenses.</p>
    </div>
  );
}

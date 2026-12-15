import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Save } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage, goalsApi } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { dateInputValue, money } from "../utils/format.js";
import { addYearsToDate, calculateGoalPlan } from "../utils/financialGoals.js";
import { ErrorState, LoadingState, PageHeading, PrimaryButton, SecondaryButton } from "../components/UI.jsx";

const categories = [
  "Marriage",
  "Buying a House",
  "Buying a Car",
  "Higher Education",
  "Foreign Trip",
  "Business / Startup",
  "Emergency Fund",
  "Retirement Planning",
  "Other Personal Goals",
];
const priorities = ["High", "Medium", "Low"];

function blankGoal() {
  const startDate = dateInputValue();
  return {
    goalName: "",
    category: "Other Personal Goals",
    targetAmount: "",
    savedAmount: "0",
    startDate,
    targetDate: addYearsToDate(startDate, 1),
    priority: "Medium",
    description: "",
  };
}

function inputDate(value) {
  return new Date(value).toISOString().slice(0, 10);
}

export default function FinancialGoalForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const notify = useToast();
  const [values, setValues] = useState(blankGoal);
  const [duration, setDuration] = useState("1");
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await goalsApi.get(id);
      const goal = data.data;
      const startDate = inputDate(goal.startDate);
      const targetDate = inputDate(goal.targetDate);
      const matchingDuration = Array.from({ length: 10 }, (_, index) => String(index + 1))
        .find((years) => addYearsToDate(startDate, years) === targetDate);
      setDuration(matchingDuration || "custom");
      setValues({
        goalName: goal.goalName,
        category: goal.category,
        targetAmount: String(goal.targetAmount),
        savedAmount: String(goal.initialSavedAmount ?? goal.savedAmount),
        startDate,
        targetDate,
        priority: goal.priority,
        description: goal.description || "",
      });
      setError("");
    } catch (e) {
      setError(getErrorMessage(e));
    } finally { setLoading(false); }
  }, [id]);

  useEffect(() => {
    if (!editing) return;
    load();
  }, [editing, load]);

  const preview = useMemo(
    () => calculateGoalPlan(values.targetAmount, values.savedAmount, values.targetDate),
    [values.targetAmount, values.savedAmount, values.targetDate],
  );
  const maximumDate = addYearsToDate(values.startDate, 10);

  const update = (event) => {
    const { name, value } = event.target;
    setValues((current) => {
      if (name === "startDate") {
        return {
          ...current,
          startDate: value,
          ...(duration !== "custom" && { targetDate: addYearsToDate(value, duration) }),
        };
      }
      if (name === "targetDate") return { ...current, targetDate: value };
      return { ...current, [name]: value };
    });
    if (name === "targetDate") setDuration("custom");
  };

  const updateDuration = (value) => {
    setDuration(value);
    if (value !== "custom") {
      setValues((current) => ({ ...current, targetDate: addYearsToDate(current.startDate, value) }));
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const targetAmount = Number(values.targetAmount);
    const savedAmount = Number(values.savedAmount);
    if (!Number.isFinite(targetAmount) || targetAmount <= 0 || !Number.isFinite(savedAmount) || savedAmount < 0 || savedAmount > targetAmount) {
      notify("Enter a valid target amount and a saved amount no greater than the target.", "error");
      return;
    }
    if (!values.startDate || !values.targetDate || values.targetDate <= values.startDate || values.targetDate > maximumDate) {
      notify("Choose a target date after the start date and within 10 years.", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...values,
        targetAmount,
        savedAmount,
      };
      const response = editing ? await goalsApi.update(id, payload) : await goalsApi.create(payload);
      notify(editing ? "Financial goal updated." : "Financial goal created.");
      navigate(`/goals/${response.data.data._id}`, { replace: true });
    } catch (e) { notify(getErrorMessage(e), "error"); }
    finally { setSaving(false); }
  };

  if (loading) return <LoadingState label="Loading your financial goal..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="mx-auto max-w-4xl animate-rise-in">
      <PageHeading eyebrow={editing ? "Update your plan" : "Plan for the future"} title={editing ? "Edit financial goal" : "Create a financial goal"} description="Choose a target, timeline, and priority. You can add savings contributions at any time." action={<SecondaryButton onClick={() => navigate(editing ? `/goals/${id}` : "/goals")}><ArrowLeft size={16} /> Back</SecondaryButton>} />
      <form onSubmit={submit} className="card p-5 sm:p-8">
        <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label" htmlFor="goalName">Goal name</label><input id="goalName" name="goalName" className="field" placeholder="e.g. Our first home" maxLength="100" value={values.goalName} onChange={update} required /></div>
          <div><label className="label" htmlFor="category">Goal category</label><select id="category" name="category" className="field" value={values.category} onChange={update}>{categories.map((category) => <option key={category}>{category}</option>)}</select></div>
          <div><label className="label" htmlFor="priority">Priority</label><select id="priority" name="priority" className="field" value={values.priority} onChange={update}>{priorities.map((priority) => <option key={priority}>{priority}</option>)}</select></div>
          <div><label className="label" htmlFor="targetAmount">Target amount (INR)</label><div className="relative"><span className="absolute left-3.5 top-2.5 text-sm text-muted">₹</span><input id="targetAmount" name="targetAmount" className="field pl-8" type="number" step="0.01" min="0.01" placeholder="10,00,000" value={values.targetAmount} onChange={update} required /></div></div>
          <div><label className="label" htmlFor="savedAmount">Already saved (INR)</label><div className="relative"><span className="absolute left-3.5 top-2.5 text-sm text-muted">₹</span><input id="savedAmount" name="savedAmount" className="field pl-8" type="number" step="0.01" min="0" placeholder="0.00" value={values.savedAmount} onChange={update} required /></div></div>
          <div><label className="label" htmlFor="startDate">Starting date</label><div className="relative"><CalendarDays size={16} className="pointer-events-none absolute left-3.5 top-3 text-muted" /><input id="startDate" name="startDate" className="field pl-9" type="date" value={values.startDate} onChange={update} required /></div></div>
          <div><label className="label" htmlFor="duration">Planning duration (up to 10 years)</label><select id="duration" className="field" value={duration} onChange={(event) => updateDuration(event.target.value)}><option value="custom">Custom target date</option>{Array.from({ length: 10 }, (_, index) => <option key={index + 1} value={String(index + 1)}>{index + 1} {index === 0 ? "year" : "years"}</option>)}</select></div>
          <div><label className="label" htmlFor="targetDate">Target completion date</label><div className="relative"><CalendarDays size={16} className="pointer-events-none absolute left-3.5 top-3 text-muted" /><input id="targetDate" name="targetDate" className="field pl-9" type="date" min={values.startDate} max={maximumDate} value={values.targetDate} onChange={update} required /></div></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="description">Goal description <span className="font-normal text-[#9aa69e]">(optional)</span></label><textarea id="description" name="description" rows="3" maxLength="1000" className="field resize-y" placeholder="Add details to help you stay focused..." value={values.description} onChange={update} /></div>
        </div>

        <section className="mt-6 rounded-2xl border border-[#e5ede6] bg-[#f7faf7] p-4 sm:p-5">
          <h2 className="text-sm font-bold text-ink">Monthly savings calculator</h2>
          {preview ? <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[["Target amount", money(preview.targetAmount)], ["Already saved", money(preview.savedAmount)], ["Remaining amount", money(preview.remainingAmount)], ["Remaining months", String(preview.remainingMonths)]].map(([label, amount]) => <div key={label} className="rounded-xl bg-white p-3"><p className="text-[10px] font-medium text-muted">{label}</p><p className="mt-1 text-sm font-bold text-ink">{amount}</p></div>)}
            <div className="rounded-xl bg-white p-3 sm:col-span-2 lg:col-span-4"><p className="text-[10px] font-medium text-muted">Required monthly savings</p><p className="mt-1 text-xl font-bold text-forest">{preview.monthlySavingsRequired == null ? "Target date has passed" : money(preview.monthlySavingsRequired)}<span className="ml-1 text-xs font-medium text-muted">{preview.monthlySavingsRequired == null ? "" : "per month"}</span></p></div>
          </div> : <p className="mt-3 text-sm text-muted">Enter a valid target and saved amount to preview your monthly plan.</p>}
        </section>

        <div className="mt-7 flex flex-col-reverse justify-end gap-3 border-t border-[#edf1ed] pt-5 sm:flex-row"><SecondaryButton type="button" onClick={() => navigate(editing ? `/goals/${id}` : "/goals")}>Cancel</SecondaryButton><PrimaryButton type="submit" disabled={saving}><Save size={16} />{saving ? "Saving..." : editing ? "Save changes" : "Create goal"}</PrimaryButton></div>
      </form>
      <p className="mt-3 text-center text-[11px] leading-5 text-muted">Goal contributions are tracked here only. They are not bank transfers and are not recorded as transaction expenses.</p>
    </div>
  );
}

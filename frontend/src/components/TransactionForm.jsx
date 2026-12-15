import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Save } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage, transactionsApi } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { dateInputValue } from "../utils/format.js";
import { LoadingState, PageHeading, PrimaryButton, SecondaryButton } from "./UI.jsx";

const categories = ["Food", "Education", "Shopping", "Transport", "Entertainment", "Health", "Bills", "Other"];
const paymentMethods = ["Cash", "Card", "Bank Transfer", "Digital Wallet", "Other"];
const blank = { title: "", amount: "", type: "expense", category: "Food", date: dateInputValue(), paymentMethod: "Card", description: "" };

export default function TransactionForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const [values, setValues] = useState(blank);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const navigate = useNavigate();
  const notify = useToast();

  useEffect(() => {
    if (!editing) return;
    transactionsApi.get(id).then(({ data }) => {
      const item = data.data;
      setValues({
        title: item.title,
        amount: String(item.amount),
        type: item.type,
        category: item.category || "",
        date: new Date(item.date).toISOString().slice(0, 10),
        paymentMethod: item.paymentMethod || "",
        description: item.description || "",
      });
      setLoading(false);
    }).catch((error) => { setLoadError(getErrorMessage(error)); setLoading(false); });
  }, [editing, id]);

  const update = (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    const amount = Number(values.amount);
    if (!values.title.trim() || !Number.isFinite(amount) || amount <= 0 || !values.date) {
      notify("Enter a title, a valid amount, and a date.", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = values.type === "income"
        ? { title: values.title.trim(), amount, type: values.type, date: values.date }
        : { ...values, title: values.title.trim(), amount };
      if (editing) await transactionsApi.update(id, payload);
      else await transactionsApi.create(payload);
      notify(editing ? "Transaction updated." : "Transaction added.");
      navigate("/transactions");
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally { setSaving(false); }
  };

  if (loading) return <LoadingState label="Loading transaction..." />;
  if (loadError) return <div className="card p-7"><p className="font-semibold">Unable to load transaction</p><p className="mt-1 text-sm text-red-600">{loadError}</p><Link className="mt-4 inline-block text-sm font-semibold text-leaf" to="/transactions">Back to transactions</Link></div>;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading eyebrow={editing ? "Manage transaction" : "New entry"} title={editing ? "Edit transaction" : "Add a transaction"} description="Keep your records clear and up to date." action={<SecondaryButton onClick={() => navigate("/transactions")}><ArrowLeft size={16} /> Back</SecondaryButton>} />
      <form onSubmit={submit} className="card p-5 sm:p-8">
        <div className="mb-7 rounded-xl bg-[#f7faf7] p-1.5">
          <div className="grid grid-cols-2 gap-1">
            {["expense", "income"].map((type) => <button key={type} type="button" onClick={() => setValues((current) => type === "expense" ? { ...current, type, category: current.category || "Food", paymentMethod: current.paymentMethod || "Card" } : { ...current, type })} className={`rounded-lg py-2.5 text-sm font-semibold capitalize transition ${values.type === type ? "bg-white text-forest shadow-sm" : "text-muted hover:text-ink"}`}>{type}</button>)}
          </div>
        </div>
        <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label" htmlFor="title">{values.type === "income" ? "Income source" : "Transaction title"}</label><input id="title" name="title" className="field" placeholder={values.type === "income" ? "e.g. Salary, freelance work" : "e.g. Weekly groceries"} maxLength="100" value={values.title} onChange={update} required /></div>
          <div><label className="label" htmlFor="amount">Amount (INR)</label><div className="relative"><span className="absolute left-3.5 top-2.5 text-sm text-muted">₹</span><input id="amount" name="amount" className="field pl-8" type="number" min="0.01" step="0.01" placeholder="0.00" value={values.amount} onChange={update} required /></div></div>
          {values.type === "expense" && <div><label className="label" htmlFor="category">Category</label><select id="category" name="category" className="field" value={values.category} onChange={update}>{categories.map((category) => <option key={category}>{category}</option>)}</select></div>}
          <div><label className="label" htmlFor="date">Date</label><div className="relative"><CalendarDays size={16} className="pointer-events-none absolute left-3.5 top-3 text-muted" /><input id="date" name="date" className="field pl-9" type="date" value={values.date} onChange={update} required /></div></div>
          {values.type === "expense" && <div><label className="label" htmlFor="paymentMethod">Payment method</label><select id="paymentMethod" name="paymentMethod" className="field" value={values.paymentMethod} onChange={update}>{paymentMethods.map((method) => <option key={method}>{method}</option>)}</select></div>}
          {values.type === "expense" && <div className="sm:col-span-2"><label className="label" htmlFor="description">Description <span className="font-normal text-[#9aa69e]">(optional)</span></label><textarea id="description" name="description" rows="3" maxLength="500" className="field resize-y" placeholder="Add a note to remember what this was for..." value={values.description || ""} onChange={update} /></div>}
        </div>
        <div className="mt-7 flex flex-col-reverse justify-end gap-3 border-t border-[#edf1ed] pt-5 sm:flex-row">
          <SecondaryButton type="button" onClick={() => navigate("/transactions")}>Cancel</SecondaryButton>
          <PrimaryButton type="submit" disabled={saving}><Save size={16} />{saving ? "Saving..." : editing ? "Save changes" : "Save transaction"}</PrimaryButton>
        </div>
      </form>
    </div>
  );
}

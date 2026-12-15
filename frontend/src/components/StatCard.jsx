import { ArrowDownRight, ArrowUpRight, CircleDollarSign } from "lucide-react";
import { money } from "../utils/format.js";

const icons = { balance: CircleDollarSign, income: ArrowUpRight, expenses: ArrowDownRight };

export default function StatCard({ title, amount, icon = "balance", note, tone = "green", period = "This month" }) {
  const Icon = icons[icon] || CircleDollarSign;
  const tones = {
    green: "bg-[#eaf4ed] text-[#32815d]",
    blue: "bg-[#edf2f8] text-[#587ca0]",
    amber: "bg-[#fbf2e8] text-[#bd8050]",
    violet: "bg-[#f1eef8] text-[#8069aa]",
  };
  return (
    <div className="card group p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5.5">
      <div className="flex items-start justify-between"><div className={`grid h-10 w-10 place-items-center rounded-xl ${tones[tone]}`}><Icon size={19} strokeWidth={1.8} /></div><span className="text-[10px] font-semibold uppercase tracking-wider text-[#98a49c]">{period}</span></div>
      <p className="mt-5 text-xs font-medium text-muted">{title}</p>
      <p className="mt-1 text-[25px] font-bold tracking-tight text-ink">{money(amount)}</p>
      <p className="mt-2 text-[11px] text-muted">{note}</p>
    </div>
  );
}

import { ArrowDownLeft, ArrowUpRight, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { money, shortDate } from "../utils/format.js";

const categoryColors = {
  Food: "bg-[#f7efe5] text-[#ad7542]",
  Education: "bg-[#eeeafa] text-[#7864a5]",
  Shopping: "bg-[#f8eaea] text-[#b66565]",
  Transport: "bg-[#eaf0f6] text-[#587ca0]",
  Entertainment: "bg-[#f8edf1] text-[#b56484]",
  Health: "bg-[#e7f3ed] text-[#43876a]",
  Bills: "bg-[#f1f0e9] text-[#83794e]",
  Other: "bg-[#eef0ef] text-[#69766f]",
};

export default function TransactionTable({ items, onDelete, deletingId }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[690px] border-collapse text-left">
        <thead><tr className="border-b border-[#edf1ed] text-[10px] font-bold uppercase tracking-[.12em] text-[#89958d]">
          <th className="px-5 py-3.5">Transaction</th><th className="px-4 py-3.5">Category</th><th className="px-4 py-3.5">Date</th><th className="px-4 py-3.5">Payment</th><th className="px-4 py-3.5 text-right">Amount</th><th className="px-4 py-3.5"></th>
        </tr></thead>
        <tbody>
          {items.map((item) => (
            <tr key={item._id} className="table-row">
              <td className="px-5 py-4"><div className="flex items-center gap-3"><span className={`grid h-9 w-9 flex-none place-items-center rounded-xl ${item.type === "income" ? "bg-[#e9f4ed] text-[#32815d]" : "bg-[#f8efeb] text-[#af735a]"}`}>{item.type === "income" ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</span><div className="min-w-0"><p className="max-w-[200px] truncate text-[13px] font-semibold text-ink">{item.title}</p>{item.description && <p className="max-w-[200px] truncate text-[11px] text-muted">{item.description}</p>}</div></div></td>
              <td className="px-4 py-4"><span className={`inline-flex rounded-lg px-2.5 py-1 text-[11px] font-semibold ${item.type === "income" ? "bg-[#e9f4ed] text-[#32815d]" : categoryColors[item.category] || categoryColors.Other}`}>{item.type === "income" ? "Income" : item.category}</span></td>
              <td className="whitespace-nowrap px-4 py-4 text-xs text-[#66746b]">{shortDate(item.date)}</td>
              <td className="whitespace-nowrap px-4 py-4 text-xs text-[#66746b]">{item.paymentMethod}</td>
              <td className={`whitespace-nowrap px-4 py-4 text-right text-[13px] font-bold ${item.type === "income" ? "text-[#32815d]" : "text-ink"}`}>{item.type === "income" ? "+" : "−"}{money(item.amount)}</td>
              <td className="px-3 py-4 text-right"><div className="flex justify-end gap-1">
                <Link to={`/transactions/${item._id}/edit`} aria-label={`Edit ${item.title}`} className="rounded-lg p-2 text-[#89958d] transition hover:bg-mint hover:text-forest"><Pencil size={15} /></Link>
                <button type="button" aria-label={`Delete ${item.title}`} disabled={deletingId === item._id} onClick={() => onDelete(item)} className="rounded-lg p-2 text-[#89958d] transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"><Trash2 size={15} /></button>
              </div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

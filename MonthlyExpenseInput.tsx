import { useState } from "react";
import { Plus, Trash2, Receipt } from "lucide-react";
import { useFinance, finance, fmtVND, monthBounds, monthLabel } from "@/lib/finance-store";
import { TransactionDialog } from "./TransactionDialog";

function defaultDate(month: string) {
  const { start } = monthBounds(month);
  const d = new Date(start);
  const now = new Date();
  const day = now.getFullYear() === d.getFullYear() && now.getMonth() === d.getMonth() ? now.getDate() : 1;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function MonthlyExpenseInput({ month }: { month: string }) {
  const { transactions } = useFinance();
  const [open, setOpen] = useState(false);

  const { start, end } = monthBounds(month);
  const items = transactions
    .filter((t) => t.ts >= start && t.ts < end && t.amount < 0 && t.category !== "Investment")
    .sort((a, b) => b.ts - a.ts);
  const total = items.reduce((s, t) => s + Math.abs(t.amount), 0);

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent">
          <Receipt className="h-4 w-4" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">Monthly business expenses</p>
          <p className="text-sm font-semibold truncate">{monthLabel(month)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase text-muted-foreground">Total</p>
          <p className="text-sm font-bold tabular-nums text-warning">{fmtVND(total)}</p>
        </div>
      </div>

      <ul className="mt-3 space-y-1.5 max-h-48 overflow-y-auto">
        {items.map((t) => (
          <li key={t.id} className="grid grid-cols-[1fr_7rem_1.5rem] items-center gap-2 rounded-xl bg-background/60 p-2 text-xs">
            <div className="min-w-0">
              <p className="truncate font-medium text-sm">{t.merchant}</p>
              <p className="text-[10px] text-muted-foreground">
                {t.category} · {new Date(t.ts).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                {t.note ? ` · ${t.note}` : ""}
              </p>
            </div>
            <span className="text-right font-semibold tabular-nums text-warning">{fmtVND(t.amount)}</span>
            <button onClick={() => finance.removeTransaction(t.id)} className="justify-self-end text-muted-foreground hover:text-warning">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
        {items.length === 0 && (
          <p className="rounded-xl border border-dashed border-border/60 p-3 text-center text-xs text-muted-foreground">
            No expenses recorded for this month yet.
          </p>
        )}
      </ul>

      <button
        onClick={() => setOpen(true)}
        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-navy-gradient px-3 py-2 text-sm font-semibold text-primary-foreground shadow-soft hover:opacity-90"
      >
        <Plus className="h-4 w-4" /> Add business expense
      </button>
      <TransactionDialog open={open} onOpenChange={setOpen} kind="expense" defaultDate={defaultDate(month)} monthKey={month} />
    </div>
  );
}
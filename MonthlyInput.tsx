import { useState, useEffect } from "react";
import { CalendarDays, Save } from "lucide-react";
import {
  useFinance, finance, fmtVND, formatVNDInput, parseVNDInput,
  yearToDateMonthKeys, ensureMonth, currentMonthKey, type AllocationKey,
} from "@/lib/finance-store";

const ASSET_LABELS: Record<AllocationKey, string> = {
  stocks: "📈 Stocks", savings: "🐖 Savings", cash: "💵 Cash",
  gold: "🥇 Gold", usd: "💲 USD", other: "✨ Other",
};

function labelFor(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function MonthlyInput() {
  const finState = useFinance();
  const keys = yearToDateMonthKeys();
  const [sel, setSel] = useState<string>(currentMonthKey());
  const cur = ensureMonth(finState, sel);

  const [inc, setInc] = useState(formatVNDInput(cur.income));
  const [exp, setExp] = useState(formatVNDInput(cur.expense));
  useEffect(() => {
    const c = ensureMonth(finState, sel);
    setInc(formatVNDInput(c.income));
    setExp(formatVNDInput(c.expense));
  }, [sel, finState.months]);

  const save = () => {
    finance.setMonthIncome(sel, parseVNDInput(inc));
    finance.setMonthExpense(sel, parseVNDInput(exp));
  };

  const totalContrib = (Object.keys(cur.contributions) as AllocationKey[]).reduce((s, k) => s + (cur.contributions[k] || 0), 0);

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent">
          <CalendarDays className="h-4 w-4" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">Monthly History</p>
          <p className="text-sm font-semibold">Enter income, expense & view capital invested</p>
        </div>
        <select
          value={sel} onChange={(e) => setSel(e.target.value)}
          className="rounded-xl border border-border/60 bg-background px-3 py-2 text-xs outline-none"
        >
          {keys.map((k) => <option key={k} value={k}>{labelFor(k)}</option>)}
        </select>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="rounded-xl bg-accent/60 p-3">
          <span className="text-[11px] uppercase text-muted-foreground">Income</span>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="text-sm text-muted-foreground">₫</span>
            <input
              value={inc} onChange={(e) => setInc(formatVNDInput(e.target.value))}
              inputMode="numeric"
              className="w-full bg-transparent text-sm font-semibold tabular-nums outline-none"
            />
          </div>
        </label>
        <label className="rounded-xl bg-accent/60 p-3">
          <span className="text-[11px] uppercase text-muted-foreground">Expense</span>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="text-sm text-muted-foreground">₫</span>
            <input
              value={exp} onChange={(e) => setExp(formatVNDInput(e.target.value))}
              inputMode="numeric"
              className="w-full bg-transparent text-sm font-semibold tabular-nums outline-none"
            />
          </div>
        </label>
      </div>

      <button
        onClick={save}
        className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-navy-gradient px-3 py-2 text-sm font-semibold text-primary-foreground shadow-soft hover:opacity-90"
      >
        <Save className="h-3.5 w-3.5" /> Save month
      </button>

      <div className="mt-4">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Capital invested this month (auto-tracked)</p>
        <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {(Object.keys(ASSET_LABELS) as AllocationKey[]).map((k) => {
            const v = cur.contributions[k] || 0;
            return (
              <li key={k} className="flex items-center justify-between rounded-lg bg-background/60 px-3 py-1.5 text-xs">
                <span>{ASSET_LABELS[k]}</span>
                <span className="font-semibold tabular-nums">{fmtVND(v)}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Total contributed: <span className="font-semibold tabular-nums text-foreground">{fmtVND(totalContrib)}</span>
        </p>
      </div>
    </div>
  );
}
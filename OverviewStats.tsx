import { Wallet, TrendingUp, ArrowDownRight, Scale } from "lucide-react";
import { useFinance, fmtVND, monthStats, monthLabel, activeMonthKeys, currentMonthKey } from "@/lib/finance-store";

export function OverviewStats({
  month,
  onMonthChange,
  showSelector = true,
}: { month: string; onMonthChange?: (k: string) => void; showSelector?: boolean }) {
  const s = useFinance();
  const stats = monthStats(s, month);
  const keys = activeMonthKeys(s, 12);
  const isCurrent = month === currentMonthKey();

  const cards = [
    { label: isCurrent ? "Cash available" : "Cash (now)", value: s.cash, icon: Wallet, accent: true, sub: "Updated live" },
    { label: "Monthly revenue", value: stats.income, icon: TrendingUp, accent: true, sub: monthLabel(month) },
    { label: "Monthly business expense", value: stats.expense, icon: ArrowDownRight, accent: false, sub: monthLabel(month) },
    { label: "Net income", value: stats.net, icon: Scale, accent: stats.net >= 0, sub: "Income − Expense" },
  ];

  return (
    <div>
      {showSelector && onMonthChange && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <p className="text-xs font-medium text-muted-foreground">Viewing month:</p>
          <select
            value={month} onChange={(e) => onMonthChange(e.target.value)}
            className="rounded-xl border border-border/60 bg-card px-3 py-1.5 text-xs outline-none"
          >
            {keys.map((k) => <option key={k} value={k}>{monthLabel(k)}</option>)}
          </select>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="min-w-0 rounded-2xl border border-border/60 bg-card p-4 shadow-soft">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-xs font-medium text-muted-foreground">{c.label}</p>
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${c.accent ? "bg-mint-gradient" : "bg-accent"}`}>
                <c.icon className={`h-4 w-4 ${c.accent ? "text-navy-deep" : "text-foreground"}`} />
              </div>
            </div>
            <p title={fmtVND(c.value)} className="mt-3 truncate text-lg font-semibold tracking-tight tabular-nums">{fmtVND(c.value)}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{c.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
import { ArrowUpRight, ArrowDownRight, Wallet, TrendingUp, PiggyBank, LineChart, RotateCcw, Scale } from "lucide-react";
import { useFinance, finance, fmtVND, portfolioValue, portfolioCost, monthlyIncomeFromSources } from "@/lib/finance-store";
import { useUI, t } from "@/lib/ui-store";

function startOfMonth() {
  const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime();
}

export function StatCards() {
  const { lang } = useUI();
  const { cash, transactions, holdings, goals, incomeSources } = useFinance();
  const month = startOfMonth();
  const monthly = transactions.filter((t) => t.ts >= month);
  const txIncome = monthly.filter((t) => t.amount > 0 && t.category === "Income").reduce((s, t) => s + t.amount, 0);
  const recurring = monthlyIncomeFromSources(incomeSources);
  const income  = Math.max(txIncome, recurring);
  const expense = monthly.filter((t) => t.amount < 0 && t.category !== "Investment").reduce((s, t) => s + Math.abs(t.amount), 0);
  const net     = income - expense;
  const savings = goals.reduce((s, g) => s + g.current, 0);
  const invest  = portfolioValue(holdings);
  const investCost = portfolioCost(holdings);
  const investPct  = investCost ? ((invest - investCost) / investCost) * 100 : 0;
  const total   = cash + invest + savings;

  const cards = [
    { label: t("totalBalance", lang),   value: total,    sub: t("totalBalanceSub", lang), icon: Wallet,    accent: false, change: null as number | null },
    { label: t("cashAvailable", lang),  value: cash,     sub: t("cashAvailableSub", lang), icon: Wallet,  accent: true,  change: null },
    { label: t("monthlyIncome", lang),  value: income,   sub: t("monthlyIncomeSub", lang),  icon: TrendingUp, accent: true, change: null },
    { label: t("monthlyExpense", lang), value: expense,  sub: t("thisMonth", lang),            icon: ArrowDownRight, accent: false, change: null },
    { label: t("netIncome", lang),      value: net,      sub: t("incomeMinusExpense", lang),      icon: Scale,     accent: net >= 0, change: null },
    { label: t("investmentsLabel", lang),     value: invest,   sub: `${holdings.length} ${t("stocksCount", lang)}`, icon: LineChart, accent: true, change: investPct },
    { label: t("savingsGoals", lang),   value: savings,  sub: `${goals.length} ${t("goalsCount", lang)}`, icon: PiggyBank, accent: true, change: null },
  ];

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
        {cards.map((c) => (
          <div key={c.label} className="min-w-0 rounded-2xl border border-border/60 bg-card p-4 shadow-soft">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-xs font-medium text-muted-foreground">{c.label}</p>
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${c.accent ? "bg-mint-gradient" : "bg-accent"}`}>
                <c.icon className={`h-4 w-4 ${c.accent ? "text-navy-deep" : "text-foreground"}`} />
              </div>
            </div>
            <p title={fmtVND(c.value)} className="mt-3 truncate text-lg font-semibold tracking-tight tabular-nums">{fmtVND(c.value)}</p>
            <div className="mt-1 text-[11px] text-muted-foreground">
              {c.change !== null ? (
                <span className={`inline-flex items-center gap-0.5 font-medium ${c.change >= 0 ? "text-success" : "text-warning"}`}>
                  {c.change >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                  {c.change >= 0 ? "+" : ""}{c.change.toFixed(1)}% P&L
                </span>
              ) : c.sub}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-end">
        <button
          onClick={() => { if (confirm(t("resetConfirm", lang))) finance.reset(); }}
          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="h-3 w-3" /> {t("resetDemo", lang)}
        </button>
      </div>
    </div>
  );
}

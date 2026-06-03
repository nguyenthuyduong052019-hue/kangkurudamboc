import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { useMemo } from "react";
import { useFinance, fmtVND, portfolioValue } from "@/lib/finance-store";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { useUI, t } from "@/lib/ui-store";

export function NetWorthChart() {
  const { lang } = useUI();
  const { cash, transactions, holdings, goals } = useFinance();
  const invest = portfolioValue(holdings);
  const savings = goals.reduce((s, g) => s + g.current, 0);
  const total = cash + invest + savings;

  // Build a daily net-worth series for the last 30 days from cash flow.
  const data = useMemo(() => {
    const days = 30;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const sorted = [...transactions].sort((a, b) => a.ts - b.ts);
    // running cash since first tx
    const points: { d: string; v: number }[] = [];
    // cash today is `cash`; walk backwards by undoing tx
    let running = cash;
    const dailyDeltas = new Array(days).fill(0);
    for (const t of sorted) {
      const dayDiff = Math.floor((today.getTime() - new Date(t.ts).setHours(0,0,0,0)) / 86400_000);
      if (dayDiff >= 0 && dayDiff < days) dailyDeltas[days - 1 - dayDiff] += t.amount;
    }
    // value today
    let value = cash;
    const todayValues: number[] = new Array(days);
    todayValues[days - 1] = value;
    for (let i = days - 1; i > 0; i--) {
      value -= dailyDeltas[i];
      todayValues[i - 1] = value;
    }
    for (let i = 0; i < days; i++) {
      const date = new Date(today.getTime() - (days - 1 - i) * 86400_000);
      points.push({
        d: date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
        v: Math.max(0, todayValues[i]) + invest + savings,
      });
    }
    return points;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cash, transactions, invest, savings]);

  const first = data[0]?.v ?? total;
  const change = first ? ((total - first) / first) * 100 : 0;
  const positive = change >= 0;

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{t("netWorth", lang)}</p>
          <h3 className="mt-1 text-3xl font-bold tracking-tight tabular-nums">{fmtVND(total)}</h3>
          <span className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${positive ? "bg-mint/30 text-navy-deep" : "bg-warning/15 text-warning"}`}>
            {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {positive ? "+" : ""}{change.toFixed(1)}% · {t("days30", lang)}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-lg bg-accent px-3 py-1.5"><p className="text-muted-foreground">{t("cash", lang)}</p><p className="font-semibold tabular-nums">{fmtVND(cash)}</p></div>
          <div className="rounded-lg bg-accent px-3 py-1.5"><p className="text-muted-foreground">{t("invest", lang)}</p><p className="font-semibold tabular-nums">{fmtVND(invest)}</p></div>
          <div className="rounded-lg bg-accent px-3 py-1.5"><p className="text-muted-foreground">{t("goalsShort", lang)}</p><p className="font-semibold tabular-nums">{fmtVND(savings)}</p></div>
        </div>
      </div>

      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="oklch(0.86 0.13 165)" stopOpacity={0.55} />
                <stop offset="100%" stopColor="oklch(0.86 0.13 165)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
            <XAxis dataKey="d" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} interval={Math.floor(data.length / 6)} />
            <YAxis hide />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => [fmtVND(v), "Net worth"]} />
            <Area type="monotone" dataKey="v" stroke="oklch(0.55 0.12 175)" strokeWidth={2.5} fill="url(#nwGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

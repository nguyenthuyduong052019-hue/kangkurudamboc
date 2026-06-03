import { useFinance, fmtVND, STOCKS, portfolioValue, portfolioCost } from "@/lib/finance-store";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useUI, t } from "@/lib/ui-store";

export function Portfolio() {
  const { lang } = useUI();
  const { holdings } = useFinance();

  const rows = holdings.map((h) => {
    const meta = STOCKS[h.ticker];
    const last = meta?.last ?? 0;
    const value = h.shares * last;
    const cost = h.shares * h.avg;
    const pl = value - cost;
    const plPct = cost ? (pl / cost) * 100 : 0;
    return { ...h, last, sector: meta?.sector ?? "—", color: meta?.color ?? "#888", value, cost, pl, plPct };
  });
  const total = portfolioValue(holdings);
  const totalCost = portfolioCost(holdings);
  const totalPL = total - totalCost;
  const totalPLPct = totalCost ? (totalPL / totalCost) * 100 : 0;
  const positiveTotal = totalPL >= 0;
  const pieData = rows.map((r) => ({ ticker: r.ticker, value: r.value, color: r.color }));

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{t("investmentPortfolio", lang)}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight">{fmtVND(total)}</p>
          <span className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${positiveTotal ? "text-success" : "text-warning"}`}>
            {positiveTotal ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {positiveTotal ? "+" : ""}{fmtVND(totalPL)} ({totalPLPct.toFixed(1)}%)
          </span>
        </div>
        {rows.length > 0 && (
          <div className="h-20 w-20">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" innerRadius={22} outerRadius={36} stroke="none">
                  {pieData.map((p) => <Cell key={p.ticker} fill={p.color} />)}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }}
                  itemStyle={{ color: "var(--popover-foreground)" }}
                  labelStyle={{ color: "var(--popover-foreground)", fontWeight: 600 }}
                  formatter={(v: number, _n, ctx) => [fmtVND(v), (ctx as any)?.payload?.ticker]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border/60 bg-background/60 p-4 text-center text-xs text-muted-foreground">
          {t("noHoldings", lang)}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border/60">
          {rows.map((r) => {
            const positive = r.pl >= 0;
            const weight = total ? (r.value / total) * 100 : 0;
            return (
              <li key={r.ticker} className="flex items-center gap-3 py-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white" style={{ background: r.color }}>
                  {r.ticker}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold">{r.ticker}</p>
                    <p className="text-sm font-semibold tabular-nums">{fmtVND(r.value)}</p>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                    <span>{r.shares} sh · avg {fmtVND(r.avg)} · {weight.toFixed(0)}%</span>
                    <span className={`inline-flex items-center font-medium ${positive ? "text-success" : "text-warning"}`}>
                      {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                      {positive ? "+" : ""}{r.plPct.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

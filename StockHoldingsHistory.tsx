import { Layers } from "lucide-react";
import { useFinance, fmtVND, monthLabel, activeMonthKeys } from "@/lib/finance-store";

/**
 * Shows month-by-month cumulative shares + value per ticker,
 * plus the weight of each ticker in the current month's total holdings value.
 */
export function StockHoldingsHistory() {
  const state = useFinance();
  const { investmentLog, stockConfigs } = state;
  const months = activeMonthKeys(state, 12).slice(-6);
  const tickers = stockConfigs.map((c) => c.ticker);

  // Build cumulative shares per ticker by end of each month
  const sharesByMonth: Record<string, Record<string, number>> = {};
  const running: Record<string, number> = {};
  for (const t of tickers) running[t] = 0;

  const allMonthsSorted = [...new Set(investmentLog.map((e) => e.monthKey))].sort();
  const events = [...investmentLog].sort((a, b) => a.ts - b.ts);

  const monthSet = new Set([...months, ...allMonthsSorted]);
  const orderedMonths = [...monthSet].sort();

  for (const mk of orderedMonths) {
    for (const e of events) {
      if (e.monthKey !== mk) continue;
      if (e.kind === "stock-buy" || e.kind === "stock-sell") {
        const sh = parseInt((e.detail || "").split(" ")[0] || "0", 10);
        if (!Number.isFinite(sh)) continue;
        running[e.asset] = (running[e.asset] || 0) + (e.kind === "stock-buy" ? sh : -sh);
      }
    }
    sharesByMonth[mk] = { ...running };
  }

  // Last column = current weights using latest snapshot
  const latest = sharesByMonth[orderedMonths[orderedMonths.length - 1]] || {};
  const currentValues: Record<string, number> = {};
  for (const t of tickers) {
    const cfg = stockConfigs.find((c) => c.ticker === t);
    currentValues[t] = (latest[t] || 0) * (cfg?.price || 0);
  }
  const totalCurrent = Object.values(currentValues).reduce((a, b) => a + b, 0);

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
          <Layers className="h-4 w-4 text-navy-deep" />
        </span>
        <div>
          <p className="text-xs font-medium text-muted-foreground">Holdings History</p>
          <p className="text-sm font-semibold">Shares & value held per ticker by month</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              <th className="px-2 py-2">Ticker</th>
              {months.map((m) => (
                <th key={m} className="px-2 py-2 text-right">{monthLabel(m).replace(" 2026", "")}</th>
              ))}
              <th className="px-2 py-2 text-right">Current value</th>
              <th className="px-2 py-2 text-right">Weight</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {tickers.map((t) => {
              const cfg = stockConfigs.find((c) => c.ticker === t);
              const value = currentValues[t];
              const weight = totalCurrent > 0 ? (value / totalCurrent) * 100 : 0;
              return (
                <tr key={t}>
                  <td className="px-2 py-2">
                    <span className="font-bold">{t}</span>
                    <span className="ml-1 text-[10px] text-muted-foreground">{cfg?.name}</span>
                  </td>
                  {months.map((m) => {
                    const sh = sharesByMonth[m]?.[t] || 0;
                    const val = sh * (cfg?.price || 0);
                    return (
                      <td key={m} className="px-2 py-2 text-right tabular-nums">
                        <div>{sh}</div>
                        <div className="text-[10px] text-muted-foreground">{sh > 0 ? fmtVND(val) : "—"}</div>
                      </td>
                    );
                  })}
                  <td className="px-2 py-2 text-right font-semibold tabular-nums">{fmtVND(value)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {weight > 0 ? `${weight.toFixed(1)}%` : "—"}
                  </td>
                </tr>
              );
            })}
            {tickers.length === 0 && (
              <tr><td colSpan={months.length + 3} className="p-4 text-center text-xs text-muted-foreground">No stocks configured.</td></tr>
            )}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-border text-xs font-semibold">
              <td className="px-2 py-2">Total</td>
              {months.map((m) => {
                const sum = tickers.reduce((s, t) => {
                  const cfg = stockConfigs.find((c) => c.ticker === t);
                  return s + (sharesByMonth[m]?.[t] || 0) * (cfg?.price || 0);
                }, 0);
                return (
                  <td key={m} className="px-2 py-2 text-right tabular-nums">{sum > 0 ? fmtVND(sum) : "—"}</td>
                );
              })}
              <td className="px-2 py-2 text-right tabular-nums">{fmtVND(totalCurrent)}</td>
              <td className="px-2 py-2 text-right tabular-nums">100%</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
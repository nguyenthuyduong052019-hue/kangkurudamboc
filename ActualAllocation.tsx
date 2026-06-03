import { useState } from "react";
import { PieChart as PieIcon, Wallet, Zap, ArrowRight } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  useFinance, finance, fmtVND, formatVNDInput, parseVNDInput,
  type AllocationKey, type AssetKey,
} from "@/lib/finance-store";

const META: Record<AllocationKey, { label: string; emoji: string; color: string }> = {
  stocks:  { label: "Stocks",   emoji: "📈", color: "oklch(0.55 0.12 175)" },
  savings: { label: "Savings",  emoji: "🐖", color: "oklch(0.86 0.13 165)" },
  cash:    { label: "Cash",     emoji: "💵", color: "oklch(0.7 0.05 250)"  },
  gold:    { label: "Gold",     emoji: "🥇", color: "oklch(0.82 0.16 85)"  },
  usd:     { label: "USD",      emoji: "💲", color: "oklch(0.6 0.13 145)"  },
  other:   { label: "Other",    emoji: "✨", color: "oklch(0.7 0.05 295)"  },
};

function portfolioStockValue(holdings: { ticker: string; shares: number }[], stockConfigs: any[]) {
  return holdings.reduce((s, h) => {
    const cfg = stockConfigs.find((c) => c.ticker === h.ticker);
    return s + (cfg ? cfg.price * h.shares : 0);
  }, 0);
}

export function ActualAllocation() {
  const { allocation, cash, assetBalances, actualHoldings, stockConfigs } = useFinance();
  const [flash, setFlash] = useState<{ ok: boolean; msg: string } | null>(null);

  const actualStocksValue = portfolioStockValue(
    Object.entries(actualHoldings).map(([ticker, shares]) => ({ ticker, shares })),
    stockConfigs,
  );

  const actualByKey: Record<AllocationKey, number> = {
    stocks: actualStocksValue,
    savings: assetBalances.savings,
    cash: assetBalances.cash,
    gold: assetBalances.gold,
    usd: assetBalances.usd,
    other: assetBalances.other,
  };
  const totalActual = (Object.keys(actualByKey) as AllocationKey[]).reduce((s, k) => s + actualByKey[k], 0);
  // The portfolio % targets apply to all invested assets. Goal balance per asset.
  const goalTotal = totalActual + cash; // include unallocated cash in pie of "what should be"

  const rows = (Object.keys(META) as AllocationKey[]).map((k) => {
    const plannedPct = allocation[k] || 0;
    const goalAmt = (goalTotal * plannedPct) / 100;
    const actualAmt = actualByKey[k];
    const actualPct = totalActual > 0 ? (actualAmt / totalActual) * 100 : 0;
    const gap = goalAmt - actualAmt; // positive = need to add
    return { k, plannedPct, goalAmt, actualAmt, actualPct, gap };
  });

  const pieData = rows.filter((r) => r.actualAmt > 0).map((r) => ({
    name: META[r.k].label, value: r.actualAmt, color: META[r.k].color, k: r.k,
  }));

  const flashFor = (ok: boolean, msg: string) => { setFlash({ ok, msg }); setTimeout(() => setFlash(null), 2500); };

  const autoAllocate = (k: AllocationKey, gap: number) => {
    if (k === "stocks") {
      document.getElementById("stocks")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const target = Math.min(gap, cash);
    if (target <= 0) { flashFor(false, "No gap to fill or insufficient cash."); return; }
    const res = finance.allocateCashToAsset(k as AssetKey, target);
    if (res.ok) flashFor(true, `Allocated ${fmtVND(target)} from cash → ${META[k].label}.`);
    else flashFor(false, res.error || "Failed");
  };

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent">
          <PieIcon className="h-4 w-4" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">Portfolio Rebalancing</p>
          <p className="text-sm font-semibold">Allocate cash to reach your target %</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase text-muted-foreground">Invested</p>
          <p className="text-sm font-bold tabular-nums">{fmtVND(totalActual)}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-xl bg-mint-gradient/30 p-3">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-navy-deep" />
          <div>
            <p className="text-[10px] uppercase text-muted-foreground">Cash balance available to allocate</p>
            <p className="text-lg font-bold tabular-nums">{fmtVND(cash)}</p>
          </div>
        </div>
        <p className="text-[10px] text-muted-foreground max-w-[40%] text-right">
          Goal balances are <span className="font-semibold text-foreground">target % × (cash + invested)</span>. Auto-allocate moves cash into the asset to close the gap.
        </p>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="px-2 py-2">Asset</th>
                <th className="px-2 py-2 text-right">Target %</th>
                <th className="px-2 py-2 text-right">Goal</th>
                <th className="px-2 py-2 text-right">Actual balance</th>
                <th className="px-2 py-2 text-right">Actual %</th>
                <th className="px-2 py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((r) => (
                <tr key={r.k}>
                  <td className="px-2 py-2">
                    <span className="mr-1">{META[r.k].emoji}</span>
                    <span className="font-medium">{META[r.k].label}</span>
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">{r.plannedPct}%</td>
                  <td className="px-2 py-2 text-right tabular-nums">{fmtVND(r.goalAmt)}</td>
                  <td className="px-2 py-2 text-right">
                    {r.k === "stocks" ? (
                      <span className="tabular-nums">{fmtVND(r.actualAmt)}</span>
                    ) : (
                      <input
                        value={formatVNDInput(r.actualAmt)}
                        onChange={(e) => finance.setAssetBalance(r.k as AssetKey, parseVNDInput(e.target.value))}
                        inputMode="numeric"
                        className="w-28 rounded-md bg-accent px-2 py-1 text-right text-xs tabular-nums outline-none"
                      />
                    )}
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">{r.actualPct.toFixed(1)}%</td>
                  <td className="px-2 py-2 text-xs">
                    {Math.abs(r.gap) < 1000 ? (
                      <span className="text-muted-foreground">On target ✓</span>
                    ) : r.k === "stocks" ? (
                      <button onClick={() => autoAllocate(r.k, r.gap)} className="inline-flex items-center gap-1 rounded-lg bg-navy-gradient px-2.5 py-1 text-[11px] font-semibold text-primary-foreground shadow-soft hover:opacity-90">
                        Trade Stocks <ArrowRight className="h-3 w-3" />
                      </button>
                    ) : r.gap > 0 ? (
                      <button
                        onClick={() => autoAllocate(r.k, r.gap)}
                        disabled={cash <= 0}
                        className="inline-flex items-center gap-1 rounded-lg bg-success/15 px-2.5 py-1 text-[11px] font-semibold text-success hover:bg-success/25 disabled:cursor-not-allowed disabled:opacity-50"
                        title={cash < r.gap ? `Insufficient cash — will allocate available ${fmtVND(cash)}` : ""}
                      >
                        <Zap className="h-3 w-3" /> Auto-allocate {fmtVND(Math.min(r.gap, cash))}
                      </button>
                    ) : (
                      <span className="text-warning">Over by {fmtVND(Math.abs(r.gap))}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {flash && (
            <div className={`mt-2 rounded-lg border px-3 py-2 text-xs ${flash.ok ? "border-success/30 bg-success/10 text-success" : "border-warning/30 bg-warning/10 text-warning"}`}>{flash.msg}</div>
          )}
        </div>
        <div className="flex flex-col items-center justify-center">
          <div className="h-40 w-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" innerRadius={42} outerRadius={68} stroke="none">
                  {pieData.map((p) => <Cell key={p.k} fill={p.color} />)}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }}
                  itemStyle={{ color: "var(--popover-foreground)" }}
                  labelStyle={{ color: "var(--popover-foreground)", fontWeight: 600 }}
                  formatter={(v: number, _n, ctx) => [fmtVND(v), (ctx as any)?.payload?.name]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[10px] uppercase text-muted-foreground">Actual mix</p>
        </div>
      </div>
    </div>
  );
}
import { useMemo, useState } from "react";
import { PieChart as PieIcon } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useFinance, fmtVND, STOCKS } from "@/lib/finance-store";

type SortKey = "ticker" | "name" | "shares" | "value" | "weight";

/** Live portfolio weight breakdown for stocks currently held. */
export function StockWeightBreakdown() {
  const { investmentLog, stockConfigs } = useFinance();
  const [sortKey, setSortKey] = useState<SortKey>("weight");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // Derive current shares per ticker from investmentLog (single source of truth).
  const sharesByTicker = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of investmentLog) {
      if (e.kind !== "stock-buy" && e.kind !== "stock-sell") continue;
      const sh = parseInt((e.detail || "").split(" ")[0] || "0", 10);
      if (!Number.isFinite(sh)) continue;
      m[e.asset] = (m[e.asset] || 0) + (e.kind === "stock-buy" ? sh : -sh);
    }
    return m;
  }, [investmentLog]);

  const rows = useMemo(() => {
    return stockConfigs
      .map((cfg) => {
        const shares = Math.max(0, sharesByTicker[cfg.ticker] || 0);
        const value = shares * (cfg.price || 0);
        const color = STOCKS[cfg.ticker]?.color || "#888";
        return { ticker: cfg.ticker, name: cfg.name, color, shares, value };
      })
      .filter((r) => r.shares > 0 && r.value > 0);
  }, [stockConfigs, sharesByTicker]);

  const total = rows.reduce((s, r) => s + r.value, 0);
  const weighted = rows.map((r) => ({ ...r, weight: total > 0 ? (r.value / total) * 100 : 0 }));

  const sorted = [...weighted].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    switch (sortKey) {
      case "ticker": return a.ticker.localeCompare(b.ticker) * dir;
      case "name": return (a.name || "").localeCompare(b.name || "") * dir;
      case "shares": return (a.shares - b.shares) * dir;
      case "value": return (a.value - b.value) * dir;
      case "weight":
      default: return (a.weight - b.weight) * dir;
    }
  });

  const toggleSort = (k: SortKey) => {
    if (k === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(k); setSortDir(k === "ticker" || k === "name" ? "asc" : "desc"); }
  };

  const SortTh = ({ k, label, align = "left" }: { k: SortKey; label: string; align?: "left" | "right" }) => (
    <th className={`px-2 py-2 ${align === "right" ? "text-right" : "text-left"}`}>
      <button onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 hover:text-foreground">
        {label}{sortKey === k && <span className="text-[9px]">{sortDir === "asc" ? "▲" : "▼"}</span>}
      </button>
    </th>
  );

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
          <PieIcon className="h-4 w-4 text-navy-deep" />
        </span>
        <div>
          <p className="text-xs font-medium text-muted-foreground">Portfolio Weight Breakdown</p>
          <p className="text-sm font-semibold">Live allocation across held tickers · Total {fmtVND(total)}</p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border/60 bg-background/60 p-4 text-center text-xs text-muted-foreground">
          No stocks held. Buy shares above to see weight breakdown.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <div className="flex flex-col items-center justify-center">
            <div className="h-52 w-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sorted} dataKey="value" nameKey="ticker" innerRadius={56} outerRadius={86} stroke="none">
                    {sorted.map((r) => <Cell key={r.ticker} fill={r.color || "#888"} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }}
                    itemStyle={{ color: "var(--popover-foreground)" }}
                    labelStyle={{ color: "var(--popover-foreground)", fontWeight: 600 }}
                    formatter={(v: number, _n, ctx) => {
                      const p = (ctx as { payload?: { ticker?: string; weight?: number } })?.payload;
                      return [`${fmtVND(v)} · ${p?.weight?.toFixed(1)}%`, p?.ticker];
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-1 text-[10px] uppercase text-muted-foreground">Updates live with prices & trades</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <SortTh k="ticker" label="Ticker" />
                  <SortTh k="name" label="Company" />
                  <SortTh k="shares" label="Units" align="right" />
                  <SortTh k="value" label="Current value" align="right" />
                  <SortTh k="weight" label="Weight %" align="right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {sorted.map((r) => (
                  <tr key={r.ticker}>
                    <td className="px-2 py-2">
                      <span className="inline-flex h-6 items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: r.color || "#888" }} />
                        <span className="font-bold">{r.ticker}</span>
                      </span>
                    </td>
                    <td className="px-2 py-2 text-xs text-muted-foreground">{r.name}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.shares.toLocaleString("en-US")}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{fmtVND(r.value)}</td>
                    <td className="px-2 py-2 text-right font-semibold tabular-nums">{r.weight.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border text-xs font-semibold">
                  <td className="px-2 py-2" colSpan={3}>Total</td>
                  <td className="px-2 py-2 text-right tabular-nums">{fmtVND(total)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">100.0%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
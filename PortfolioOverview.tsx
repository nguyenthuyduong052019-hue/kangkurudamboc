import { useMemo, useState } from "react";
import { Briefcase } from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  useFinance, fmtVND, type AllocationKey,
} from "@/lib/finance-store";

const SCOPES: { key: "total" | AllocationKey; label: string; emoji: string; color: string }[] = [
  { key: "total",   label: "Total Portfolio", emoji: "🌐", color: "oklch(0.55 0.12 175)" },
  { key: "stocks",  label: "Stocks",   emoji: "📈", color: "oklch(0.55 0.12 175)" },
  { key: "savings", label: "Savings",  emoji: "🐖", color: "oklch(0.86 0.13 165)" },
  { key: "cash",    label: "Cash",     emoji: "💵", color: "oklch(0.7 0.05 250)"  },
  { key: "gold",    label: "Gold",     emoji: "🥇", color: "oklch(0.82 0.16 85)"  },
  { key: "usd",     label: "USD",      emoji: "💲", color: "oklch(0.6 0.13 145)"  },
  { key: "other",   label: "Other",    emoji: "✨", color: "oklch(0.7 0.05 295)"  },
];

function compound(p: number, r: number, y: number) { return p * Math.pow(1 + r, y); }

function labelFor(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString("en-US", { month: "short" });
}

export function PortfolioOverview() {
  const { assetBalances, assetGrowth, holdings, stockConfigs, months, cash } = useFinance();
  const [scope, setScope] = useState<"total" | AllocationKey>("total");

  // Per-asset present value + weighted growth rate.
  const stocksValue = holdings.reduce((s, h) => {
    const cfg = stockConfigs.find((c) => c.ticker === h.ticker);
    return s + (cfg ? cfg.price * h.shares : 0);
  }, 0);
  const stocksWeightedGrowth = stocksValue > 0
    ? holdings.reduce((s, h) => {
        const cfg = stockConfigs.find((c) => c.ticker === h.ticker);
        return cfg ? s + cfg.price * h.shares * cfg.growth : s;
      }, 0) / stocksValue
    : (stockConfigs[0]?.growth ?? 0);

  const presentValue: Record<AllocationKey, number> = {
    stocks: stocksValue,
    savings: assetBalances.savings,
    cash: assetBalances.cash,
    gold: assetBalances.gold,
    usd: assetBalances.usd,
    other: assetBalances.other,
  };
  const growthRate: Record<AllocationKey, number> = {
    stocks: stocksWeightedGrowth,
    savings: assetGrowth.savings,
    cash: assetGrowth.cash,
    gold: assetGrowth.gold,
    usd: assetGrowth.usd,
    other: assetGrowth.other,
  };

  const totalValue = (Object.keys(presentValue) as AllocationKey[]).reduce((s, k) => s + presentValue[k], 0);
  const scopeValue = scope === "total" ? totalValue : presentValue[scope];
  // Capital invested is anchored to current value — ROI now is 0%.
  const scopeCapital = scopeValue;
  const scopeROI = 0;

  const fv = useMemo(() => {
    const compute = (years: number) => {
      if (scope !== "total") return compound(scopeValue, growthRate[scope] || 0, years);
      return (Object.keys(presentValue) as AllocationKey[])
        .reduce((s, k) => s + compound(presentValue[k], growthRate[k] || 0, years), 0);
    };
    return { y10: compute(10), y20: compute(20), y30: compute(30) };
  }, [scope, scopeValue, presentValue, growthRate]);

  // Cumulative monthly contribution chart (sorted by month key).
  const series = useMemo(() => {
    const keys = Object.keys(months).sort();
    let cum = 0;
    return keys.map((k) => {
      const m = months[k];
      const add = scope === "total"
        ? Object.values(m.contributions).reduce((a, b) => a + (b || 0), 0)
        : (m.contributions[scope] || 0);
      cum += add;
      return { m: labelFor(k), monthly: +(add / 1_000_000).toFixed(2), cumulative: +(cum / 1_000_000).toFixed(2) };
    });
  }, [months, scope]);

  const meta = SCOPES.find((s) => s.key === scope)!;

  return (
    <div id="portfolio" className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
          <Briefcase className="h-4 w-4 text-navy-deep" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">Portfolio Overview</p>
          <p className="text-sm font-semibold">Value, capital invested & growth projections</p>
        </div>
        <select
          value={scope} onChange={(e) => setScope(e.target.value as any)}
          className="rounded-xl border border-border/60 bg-background px-3 py-2 text-xs outline-none"
        >
          {SCOPES.map((s) => <option key={s.key} value={s.key}>{s.emoji} {s.label}</option>)}
        </select>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border/60 bg-background/60 p-3">
          <p className="text-[10px] uppercase text-muted-foreground">Current value</p>
          <p className="mt-1 text-lg font-bold tabular-nums truncate" title={fmtVND(scopeValue)}>{fmtVND(scopeValue)}</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-background/60 p-3">
          <p className="text-[10px] uppercase text-muted-foreground">Capital invested</p>
          <p className="mt-1 text-lg font-bold tabular-nums truncate" title={fmtVND(scopeCapital)}>{fmtVND(scopeCapital)}</p>
          <p className="text-[10px] text-muted-foreground">across {Object.keys(months).length} month(s)</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-background/60 p-3">
          <p className="text-[10px] uppercase text-muted-foreground">ROI</p>
          <p className={`mt-1 text-lg font-bold tabular-nums ${scopeROI >= 0 ? "text-success" : "text-destructive"}`}>{scopeROI.toFixed(1)}%</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { y: 10, v: fv.y10 }, { y: 20, v: fv.y20 }, { y: 30, v: fv.y30 },
        ].map((m) => (
          <div key={m.y} className="rounded-xl border border-border/60 bg-accent/40 p-3">
            <p className="text-[10px] uppercase text-muted-foreground">Year {m.y} projection</p>
            <p className="mt-1 text-lg font-bold tabular-nums truncate" title={fmtVND(m.v)}>{fmtVND(m.v)}</p>
            <p className="text-[10px] text-muted-foreground">
              ROI vs capital: <span className={`font-semibold ${m.v >= scopeCapital ? "text-success" : "text-destructive"}`}>
                {scopeCapital > 0 ? (((m.v - scopeCapital) / scopeCapital) * 100).toFixed(0) : "—"}%
              </span>
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Capital contributed ({meta.label}) — monthly + cumulative
        </p>
        <div className="mt-2 h-56">
          {series.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border/60 text-xs text-muted-foreground">
              No monthly data yet — use the Monthly History panel to add inputs.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="capGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={meta.color} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={meta.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
                <XAxis dataKey="m" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="M" />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => `${v}M ₫`} />
                <Area type="monotone" dataKey="cumulative" name="Cumulative" stroke={meta.color} strokeWidth={2.5} fill="url(#capGrad)" />
                <Area type="monotone" dataKey="monthly" name="This month" stroke="oklch(0.78 0.15 75)" strokeWidth={2} fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <p className="mt-3 text-[10px] text-muted-foreground">
        Total portfolio value: <span className="font-semibold text-foreground tabular-nums">{fmtVND(totalValue)}</span>
        {" · "}Unallocated cash balance: <span className="font-semibold text-foreground tabular-nums">{fmtVND(cash)}</span>
      </p>
    </div>
  );
}
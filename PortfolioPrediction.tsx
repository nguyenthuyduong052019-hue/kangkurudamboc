import { useMemo, useState } from "react";
import { Briefcase } from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Line, LineChart, Legend, ReferenceLine,
} from "recharts";
import { useFinance, fmtVND, type AllocationKey } from "@/lib/finance-store";
import { useLiveMarket } from "@/hooks/use-live-market";

const SCOPES: { key: "total" | AllocationKey; label: string; emoji: string; color: string }[] = [
  { key: "total",   label: "Total Portfolio", emoji: "🌐", color: "oklch(0.45 0.16 260)" },
  { key: "cash",    label: "Cash",     emoji: "💵", color: "oklch(0.7 0.05 250)"  },
  { key: "savings", label: "Savings",  emoji: "🐖", color: "oklch(0.86 0.13 165)" },
  { key: "gold",    label: "Gold",     emoji: "🥇", color: "oklch(0.82 0.16 85)"  },
  { key: "usd",     label: "USD",      emoji: "💲", color: "oklch(0.6 0.13 145)"  },
  { key: "stocks",  label: "Stocks",   emoji: "📈", color: "oklch(0.55 0.12 175)" },
  { key: "other",   label: "Other",    emoji: "✨", color: "oklch(0.7 0.05 295)"  },
];

export function PortfolioPrediction() {
  const { cash, assetBalances, assetGrowth, actualHoldings, stockConfigs, assetUnits, priceOverrides } = useFinance();
  const live = useLiveMarket();
  const [scope, setScope] = useState<"total" | AllocationKey>("total");

  const stocksValue = Object.entries(actualHoldings).reduce((s, [t, sh]) => {
    const cfg = stockConfigs.find((c) => c.ticker === t);
    return s + (cfg ? cfg.price * sh : 0);
  }, 0);
  const stocksGrowth = stocksValue > 0
    ? Object.entries(actualHoldings).reduce((s, [t, sh]) => {
        const cfg = stockConfigs.find((c) => c.ticker === t);
        return cfg ? s + cfg.price * sh * cfg.growth : s;
      }, 0) / stocksValue
    : 0;

  // Mirror AllocationPanel: gold/usd current value = units × effective price.
  const effGoldSell = priceOverrides.goldSell ?? live.sjcSellPerLuong ?? live.goldVndPerLuong ?? 0;
  const effUsd = priceOverrides.usdVnd ?? (live.usdVnd ? Math.round(live.usdVnd) : 0);
  const goldValue = assetUnits.gold > 0 && effGoldSell > 0
    ? Math.round(assetUnits.gold * effGoldSell)
    : assetBalances.gold;
  const usdValue = assetUnits.usd > 0 && effUsd > 0
    ? Math.round(assetUnits.usd * effUsd)
    : assetBalances.usd;

  const present: Record<AllocationKey, number> = {
    cash, savings: assetBalances.savings, gold: goldValue,
    usd: usdValue, other: assetBalances.other, stocks: stocksValue,
  };
  const growth: Record<AllocationKey, number> = {
    cash: 0, savings: assetGrowth.savings, gold: assetGrowth.gold,
    usd: assetGrowth.usd, other: assetGrowth.other, stocks: stocksGrowth,
  };

  const totalValue = (Object.keys(present) as AllocationKey[]).reduce((s, k) => s + present[k], 0);
  const scopeValue = scope === "total" ? totalValue : present[scope];
  // For ROI, treat remaining cash as capital (it hasn't been invested yet, so it shouldn't
  // inflate the return). Total capital = allocated capital + uninvested cash.
  // Capital invested is anchored to the current value — ROI now is 0%
  // and future projections show growth from this baseline.
  const scopeCapital = scopeValue;

  const project = (years: number) =>
    scope === "total"
      ? (Object.keys(present) as AllocationKey[]).reduce((s, k) => s + present[k] * Math.pow(1 + (growth[k] || 0), years), 0)
      : scopeValue * Math.pow(1 + (growth[scope] || 0), years);

  const milestones = [10, 20, 30].map((y) => ({ y, v: project(y) }));

  // Year-by-year line series
  const line = useMemo(() => {
    const out: any[] = [];
    for (let y = 0; y <= 30; y++) {
      const v = project(y);
      out.push({ y, value: +(v / 1_000_000).toFixed(2) });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, scopeValue, totalValue]);

  // Stack series for total
  const stack = useMemo(() => {
    if (scope !== "total") return [];
    const keys = Object.keys(present) as AllocationKey[];
    const out: any[] = [];
    for (let y = 0; y <= 30; y++) {
      const row: any = { y };
      keys.forEach((k) => { row[k] = +((present[k] * Math.pow(1 + (growth[k] || 0), y)) / 1_000_000).toFixed(2); });
      out.push(row);
    }
    return out;
  }, [scope, present, growth]);

  const meta = SCOPES.find((s) => s.key === scope)!;

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
          <Briefcase className="h-4 w-4 text-navy-deep" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">Portfolio Prediction</p>
          <p className="text-sm font-semibold">Projected value, capital & ROI</p>
        </div>
        <select value={scope} onChange={(e) => setScope(e.target.value as any)}
          className="rounded-xl border border-border/60 bg-background px-3 py-2 text-xs outline-none">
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
        </div>
        <div className="rounded-xl border border-border/60 bg-background/60 p-3">
          <p className="text-[10px] uppercase text-muted-foreground">ROI now</p>
          <p className={`mt-1 text-lg font-bold tabular-nums ${scopeValue >= scopeCapital ? "text-success" : "text-destructive"}`}>
            {scopeCapital > 0 ? (((scopeValue - scopeCapital) / scopeCapital) * 100).toFixed(1) : "—"}%
          </p>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {milestones.map((m) => (
          <div key={m.y} className="rounded-xl border border-border/60 bg-accent/40 p-3">
            <p className="text-[10px] uppercase text-muted-foreground">Year {m.y}</p>
            <p className="mt-1 text-lg font-bold tabular-nums truncate" title={fmtVND(m.v)}>{fmtVND(m.v)}</p>
            <p className="text-[10px] text-muted-foreground">
              ROI: <span className={`font-semibold ${m.v >= scopeCapital ? "text-success" : "text-destructive"}`}>
                {scopeCapital > 0 ? (((m.v - scopeCapital) / scopeCapital) * 100).toFixed(0) : "—"}%
              </span>
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Growth over 30 years — {meta.label}</p>
        <div className="mt-2 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={line} margin={{ top: 24, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 6" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="y" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="Y" />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="M" />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => `${v}M ₫`} />
              <ReferenceLine x={10} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "10y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
              <ReferenceLine x={20} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "20y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
              <ReferenceLine x={30} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "30y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
              <Line type="monotone" dataKey="value" stroke={meta.color} strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {scope === "total" && (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Asset mix growth (stacked)</p>
          <div className="mt-2 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stack} margin={{ top: 24, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 6" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="y" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="Y" />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="M" />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => `${v}M ₫`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <ReferenceLine x={10} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "10y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
                <ReferenceLine x={20} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "20y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
                <ReferenceLine x={30} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "30y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
                {(["cash","savings","gold","usd","stocks","other"] as AllocationKey[]).map((k) => (
                  <Area key={k} type="monotone" dataKey={k} name={SCOPES.find((s) => s.key === k)!.label} stackId="1"
                    stroke={SCOPES.find((s) => s.key === k)!.color} fill={SCOPES.find((s) => s.key === k)!.color} fillOpacity={0.7} />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {scope === "stocks" && (
        <>
          <StockValueStack />
          <StockWeightStack />
        </>
      )}

      <p className="mt-3 text-[10px] text-muted-foreground">
        Projections compound current asset value at the per-asset growth rate. Stocks use a value-weighted growth derived from your holdings.
      </p>
    </div>
  );
}

function StockWeightStack() {
  const { actualHoldings, stockConfigs } = useFinance();
  const tickers = Object.entries(actualHoldings).filter(([, sh]) => sh > 0).map(([t]) => t);
  const palette = ["oklch(0.55 0.12 175)", "oklch(0.32 0.05 255)", "oklch(0.78 0.15 75)", "oklch(0.86 0.13 165)", "oklch(0.62 0.18 25)", "oklch(0.6 0.18 295)", "oklch(0.5 0.12 220)", "oklch(0.7 0.13 50)"];
  const data = useMemo(() => {
    const out: any[] = [];
    for (let y = 0; y <= 30; y++) {
      const row: any = { y };
      tickers.forEach((tk) => {
        const cfg = stockConfigs.find((c) => c.ticker === tk);
        const sh = actualHoldings[tk] || 0;
        const price = cfg ? cfg.price : 0;
        const g = cfg ? cfg.growth : 0;
        row[tk] = +(sh * price * Math.pow(1 + g, y)).toFixed(0);
      });
      out.push(row);
    }
    return out;
  }, [tickers.join(","), stockConfigs]);

  if (tickers.length === 0) return null;
  return (
    <div className="mt-4">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Stock weight over 30 years (stacked %)</p>
      <div className="mt-2 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 24, right: 10, left: 0, bottom: 0 }} stackOffset="expand">
            <CartesianGrid strokeDasharray="3 6" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="y" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="Y" />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v * 100)}%`} />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }}
              formatter={(v: number, n, ctx: any) => {
                const row = ctx?.payload || {};
                const total = tickers.reduce((s, tk) => s + (row[tk] || 0), 0) || 1;
                return [`${((v / total) * 100).toFixed(1)}%`, n as string];
              }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <ReferenceLine x={10} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "10y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
            <ReferenceLine x={20} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "20y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
            <ReferenceLine x={30} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "30y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
            {tickers.map((tk, i) => (
              <Area key={tk} type="monotone" dataKey={tk} stackId="1"
                stroke={palette[i % palette.length]} fill={palette[i % palette.length]} fillOpacity={0.75} />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">
        Tickers with higher growth rates expand their share of the portfolio over time.
      </p>
    </div>
  );
}

function StockValueStack() {
  const { actualHoldings, stockConfigs } = useFinance();
  const tickers = Object.entries(actualHoldings).filter(([, sh]) => sh > 0).map(([t]) => t);
  const palette = ["oklch(0.55 0.12 175)", "oklch(0.32 0.05 255)", "oklch(0.78 0.15 75)", "oklch(0.86 0.13 165)", "oklch(0.62 0.18 25)", "oklch(0.6 0.18 295)", "oklch(0.5 0.12 220)", "oklch(0.7 0.13 50)"];
  const data = useMemo(() => {
    const out: any[] = [];
    for (let y = 0; y <= 30; y++) {
      const row: any = { y };
      tickers.forEach((tk) => {
        const cfg = stockConfigs.find((c) => c.ticker === tk);
        const sh = actualHoldings[tk] || 0;
        const price = cfg ? cfg.price : 0;
        const g = cfg ? cfg.growth : 0;
        row[tk] = +((sh * price * Math.pow(1 + g, y)) / 1_000_000).toFixed(2);
      });
      out.push(row);
    }
    return out;
  }, [tickers.join(","), stockConfigs]);
  if (tickers.length === 0) return null;
  return (
    <div className="mt-4">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Stock mix growth (stacked)</p>
      <div className="mt-2 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 24, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 6" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="y" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="Y" />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="M" />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => `${v}M ₫`} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <ReferenceLine x={10} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "10y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
            <ReferenceLine x={20} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "20y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
            <ReferenceLine x={30} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "30y", fontSize: 10, fill: "var(--muted-foreground)", position: "top" }} />
            {tickers.map((tk, i) => (
              <Area key={tk} type="monotone" dataKey={tk} stackId="1"
                stroke={palette[i % palette.length]} fill={palette[i % palette.length]} fillOpacity={0.7} />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
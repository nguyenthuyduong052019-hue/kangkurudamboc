import { useMemo, useState } from "react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ComposedChart,
  Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine,
} from "recharts";
import { LineChart as LineIcon, Plus, Trash2, TrendingUp, ArrowRightLeft } from "lucide-react";
import {
  useFinance, finance, fmtVND, formatVNDInput, parseVNDInput, monthlyBuckets,
} from "@/lib/finance-store";
import { useUI } from "@/lib/ui-store";

const STOCK_COLORS = [
  "oklch(0.55 0.12 175)",
  "oklch(0.32 0.05 255)",
  "oklch(0.78 0.15 75)",
  "oklch(0.86 0.13 165)",
  "oklch(0.62 0.18 25)",
  "oklch(0.6 0.18 295)",
  "oklch(0.5 0.12 220)",
  "oklch(0.7 0.13 50)",
];

const PHASE1_MONTHS = 60;
const HORIZON_MONTHS = 360;
const STOCK_SLOTS = 5;

function monthlyRate(annual: number) {
  return Math.pow(1 + annual, 1 / 12) - 1;
}

function accumulatedValue(month: number, r: number, firstMonthPmt: number, futurePmt: number) {
  const expectedMonths = Math.max(0, Math.min(month, PHASE1_MONTHS) - 1);
  if (r === 0) return firstMonthPmt + futurePmt * expectedMonths;
  const monthOne = firstMonthPmt * Math.pow(1 + r, month - 1);
  const monthsTwoToSixty = expectedMonths > 0
    ? futurePmt * (Math.pow(1 + r, month - 1) * (1 - Math.pow(1 + r, -expectedMonths)) / r)
    : 0;
  return monthOne + monthsTwoToSixty;
}

export function InvestmentPlanner() {
  const { lang } = useUI();
  const { stockConfigs, transactions, incomeSources, allocation, actualHoldings } = useFinance();
  const [draft, setDraft] = useState({ ticker: "", name: "", price: "", growth: "" });
  const [rebalanceOpen, setRebalanceOpen] = useState(false);

  // Only the % allocated to "stocks" (from Planned Net Income Allocation) is invested.
  // All 60 months use the same monthly contribution = current net × stocks%.
  const buckets = monthlyBuckets(transactions, incomeSources, 1);
  const stocksPct = (allocation?.stocks ?? 0) / 100;
  const monthOneContribution = Math.max(0, (buckets[0]?.net ?? 0) * stocksPct);
  const futureContribution = monthOneContribution;

  const active = stockConfigs.filter((s) => s.active);
  const monthOnePerStock = monthOneContribution / STOCK_SLOTS;
  const futurePerStock = futureContribution / STOCK_SLOTS;

  const projection = useMemo(() => {
    const stocks = active.map((s, idx) => ({
      cfg: s, color: STOCK_COLORS[idx % STOCK_COLORS.length],
      r: monthlyRate(s.growth || 0),
    }));
    const series: any[] = [];
    const milestones: Record<number, { total: number; perStock: { ticker: string; v: number }[] }> = {};

    for (let n = 1; n <= HORIZON_MONTHS; n++) {
      const row: any = { month: n, year: +(n / 12).toFixed(1) };
      let total = 0;
      stocks.forEach((s, i) => {
        const v = accumulatedValue(n, s.r, monthOnePerStock, futurePerStock);
        row[s.cfg.ticker] = Math.round(v);
        total += v;
      });
      row.total = Math.round(total);
      row.contribution = n === 1 ? Math.round(monthOneContribution) : n <= PHASE1_MONTHS ? Math.round(futureContribution) : 0;
      // Reference curve: cumulative *contributions only* (no compounding).
      // Useful as a baseline so the gap between "Portfolio" and this line is the
      // pure compound-interest gain.
      row.contributed = Math.round(n >= 1 ? monthOneContribution + Math.max(0, Math.min(n, PHASE1_MONTHS) - 1) * futureContribution : 0);
      series.push(row);
      if ([120, 240, 360].includes(n)) {
        milestones[n] = {
          total: row.total,
          perStock: stocks.map((s) => ({ ticker: s.cfg.ticker, v: row[s.cfg.ticker] })),
        };
      }
    }
    // sample every 3 months for chart perf
    const sampled = series.filter((r) => r.month % 3 === 0 || r.month === 1 || r.month === PHASE1_MONTHS);
    return { series: sampled, contributionSeries: series.filter((r) => r.month <= PHASE1_MONTHS), milestones, stocks };
  }, [active, monthOnePerStock, futurePerStock, monthOneContribution, futureContribution]);

  // Capital invested over 60 months
  const capitalTotal = monthOneContribution + futureContribution * (PHASE1_MONTHS - 1);

  // --- Planned vs Actual holdings ---
  const recos = active.map((s) => {
    const planned = s.price > 0 ? monthOnePerStock / s.price : 0;
    const actual = actualHoldings[s.ticker] ?? 0;
    const gap = planned - actual;
    return { ticker: s.ticker, name: s.name, price: s.price, planned, actual, gap };
  });
  const confirmRebalance = () => {
    const target: Record<string, number> = {};
    recos.forEach((r) => { target[r.ticker] = +r.planned.toFixed(2); });
    finance.rebalanceActualHoldings(target);
    setRebalanceOpen(false);
  };

  const submitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseVNDInput(draft.price);
    const growth = parseFloat(draft.growth.replace(/[^\d.]/g, "")) / 100;
    if (!draft.ticker.trim() || !price || isNaN(growth)) return;
    finance.addStockConfig({
      ticker: draft.ticker.trim().toUpperCase(),
      name: draft.name.trim() || draft.ticker.trim().toUpperCase(),
      price: Math.round(price),
      growth,
    });
    setDraft({ ticker: "", name: "", price: "", growth: "" });
  };

  return (
    <div id="investments" className="space-y-5">
      {/* Config */}
      <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
            <TrendingUp className="h-4 w-4 text-navy-deep" />
          </span>
          <div className="flex-1">
            <p className="text-xs font-medium text-muted-foreground">{lang === "vi" ? "Kế hoạch đầu tư cổ phiếu" : "Stock investment plan"}</p>
            <p className="text-sm font-semibold">{lang === "vi" ? "Cấu hình mã, giá & tăng trưởng" : "Configure tickers, prices & growth"}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{lang === "vi" ? "Đóng góp hàng tháng" : "Monthly contribution"}</p>
            <p className="text-sm font-bold tabular-nums">M1 {fmtVND(monthOneContribution)}</p>
            <p className="text-[10px] text-muted-foreground">M2–M60 {fmtVND(futureContribution)}</p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="px-2 py-2">On</th>
                <th className="px-2 py-2">Ticker</th>
                <th className="px-2 py-2">Name</th>
                <th className="px-2 py-2 text-right">Price (VND)</th>
                <th className="px-2 py-2 text-right">Annual growth</th>
                <th className="px-2 py-2 text-right">M1 / stock</th>
                <th className="px-2 py-2 text-right">Shares / M1</th>
                <th className="px-2 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {stockConfigs.map((s) => {
                const isActive = s.active;
                const alloc = isActive ? monthOnePerStock : 0;
                const shares = isActive && s.price > 0 ? alloc / s.price : 0;
                return (
                  <tr key={s.id} className={isActive ? "" : "opacity-50"}>
                    <td className="px-2 py-2">
                      <input type="checkbox" checked={s.active} onChange={(e) => finance.updateStockConfig(s.id, { active: e.target.checked })} className="h-4 w-4 accent-foreground" />
                    </td>
                    <td className="px-2 py-2">
                      <input value={s.ticker} onChange={(e) => finance.updateStockConfig(s.id, { ticker: e.target.value.toUpperCase() })} className="w-20 rounded-md bg-accent px-2 py-1 text-xs font-bold outline-none" />
                    </td>
                    <td className="px-2 py-2">
                      <input value={s.name} onChange={(e) => finance.updateStockConfig(s.id, { name: e.target.value })} className="w-40 rounded-md bg-accent px-2 py-1 text-xs outline-none" />
                    </td>
                    <td className="px-2 py-2 text-right">
                      <input value={formatVNDInput(s.price)} onChange={(e) => finance.updateStockConfig(s.id, { price: parseVNDInput(e.target.value) })} inputMode="numeric" className="w-28 rounded-md bg-accent px-2 py-1 text-right text-xs tabular-nums outline-none" />
                    </td>
                    <td className="px-2 py-2 text-right">
                      <input value={+(s.growth * 100).toFixed(2)} onChange={(e) => finance.updateStockConfig(s.id, { growth: (parseFloat(e.target.value) || 0) / 100 })} inputMode="decimal" className="w-20 rounded-md bg-accent px-2 py-1 text-right text-xs tabular-nums outline-none" />
                      <span className="ml-1 text-[10px] text-muted-foreground">%</span>
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">{fmtVND(alloc)}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{shares.toFixed(2)}</td>
                    <td className="px-2 py-2 text-right">
                      <button onClick={() => finance.removeStockConfig(s.id)} className="text-muted-foreground hover:text-warning">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <form onSubmit={submitNew} className="mt-3 flex flex-wrap items-center gap-2">
          <input value={draft.ticker} onChange={(e) => setDraft({ ...draft, ticker: e.target.value })} placeholder="Ticker" className="w-24 rounded-xl border border-border/60 bg-background px-3 py-2 text-sm uppercase outline-none" />
          <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Company name" className="w-44 rounded-xl border border-border/60 bg-background px-3 py-2 text-sm outline-none" />
          <input value={draft.price} onChange={(e) => setDraft({ ...draft, price: formatVNDInput(e.target.value) })} inputMode="numeric" placeholder="Price (VND)" className="w-32 rounded-xl border border-border/60 bg-background px-3 py-2 text-sm tabular-nums outline-none" />
          <input value={draft.growth} onChange={(e) => setDraft({ ...draft, growth: e.target.value })} inputMode="decimal" placeholder="Growth %" className="w-24 rounded-xl border border-border/60 bg-background px-3 py-2 text-sm tabular-nums outline-none" />
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-navy-gradient px-3 py-2 text-sm font-semibold text-primary-foreground shadow-soft hover:opacity-90">
            <Plus className="h-4 w-4" /> Add stock
          </button>
        </form>
      </div>

      {/* Milestones */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[120, 240, 360].map((m) => {
          const v = projection.milestones[m]?.total ?? 0;
          const yrs = m / 12;
          const cap = capitalTotal;
          const roi = cap > 0 ? ((v - cap) / cap) * 100 : 0;
          return (
            <div key={m} className="rounded-2xl border border-border/60 bg-card p-4 shadow-soft">
              <p className="text-xs text-muted-foreground">Year {yrs}</p>
              <p className="mt-1 text-xl font-bold tabular-nums truncate" title={fmtVND(v)}>{fmtVND(v)}</p>
              <div className="mt-2 space-y-0.5 text-[11px]">
                <p className="text-muted-foreground">Capital: <span className="tabular-nums text-foreground">{fmtVND(cap)}</span></p>
                <p className="text-muted-foreground">Value: <span className="tabular-nums text-foreground">{fmtVND(v)}</span></p>
                <p className="text-muted-foreground">ROI: <span className={`tabular-nums font-semibold ${roi >= 0 ? "text-success" : "text-destructive"}`}>{roi.toFixed(1)}%</span></p>
              </div>
            </div>
          );
        })}
        <div className="rounded-2xl border border-dashed border-border/60 bg-accent/40 p-4 text-[11px] text-muted-foreground">
          ℹ️ <span className="font-semibold text-foreground">Simulation uses Stock Investment Plan</span> — contributions are M1–M60 × planned monthly amount. Each ticker compounds with its own annual growth.
        </div>
      </div>

      {/* Actual stock investment */}
      <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent">
            <TrendingUp className="h-4 w-4" />
          </span>
          <div className="flex-1">
            <p className="text-xs font-medium text-muted-foreground">Your Actual Stock Investment</p>
            <p className="text-sm font-semibold">Held shares vs the plan</p>
          </div>
          <button
            onClick={() => setRebalanceOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-gradient px-3 py-2 text-xs font-semibold text-primary-foreground shadow-soft hover:opacity-90"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" /> Buy/Sell Based on Recommendation
          </button>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="px-2 py-2">Ticker</th>
                <th className="px-2 py-2 text-right">Planned shares</th>
                <th className="px-2 py-2 text-right">Actual shares</th>
                <th className="px-2 py-2 text-right">Actual value</th>
                <th className="px-2 py-2">Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {recos.map((r) => (
                <tr key={r.ticker}>
                  <td className="px-2 py-2 font-bold">{r.ticker}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{r.planned.toFixed(2)}</td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number" step="0.01" min={0}
                      value={r.actual}
                      onChange={(e) => finance.setActualHolding(r.ticker, parseFloat(e.target.value) || 0)}
                      className="w-20 rounded-md bg-accent px-2 py-1 text-right text-xs tabular-nums outline-none"
                    />
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">{fmtVND(r.actual * r.price)}</td>
                  <td className="px-2 py-2 text-xs">
                    {Math.abs(r.gap) < 0.01 ? (
                      <span className="text-muted-foreground">On target ✓</span>
                    ) : r.gap > 0 ? (
                      <span className="text-success">Recommend: Buy {r.gap.toFixed(2)} shares ({fmtVND(r.gap * r.price)})</span>
                    ) : (
                      <span className="text-destructive">Recommend: Sell {Math.abs(r.gap).toFixed(2)} shares ({fmtVND(Math.abs(r.gap) * r.price)})</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={rebalanceOpen} onOpenChange={setRebalanceOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm rebalance to plan</DialogTitle>
            <DialogDescription>
              We will set your actual holdings to match the Stock Investment Plan exactly.
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-1.5 text-sm">
            {recos.map((r) => (
              <li key={r.ticker} className="flex items-center justify-between rounded-lg bg-accent/60 px-3 py-2">
                <span className="font-semibold">{r.ticker}</span>
                <span className={`text-xs ${Math.abs(r.gap) < 0.01 ? "text-muted-foreground" : r.gap > 0 ? "text-success" : "text-destructive"}`}>
                  {Math.abs(r.gap) < 0.01 ? "No change" : r.gap > 0
                    ? `Buy ${r.gap.toFixed(2)} (${fmtVND(r.gap * r.price)})`
                    : `Sell ${Math.abs(r.gap).toFixed(2)} (${fmtVND(Math.abs(r.gap) * r.price)})`}
                </span>
              </li>
            ))}
          </ul>
          <DialogFooter>
            <button onClick={() => setRebalanceOpen(false)} className="rounded-xl border border-border/60 px-3 py-2 text-sm">Cancel</button>
            <button onClick={confirmRebalance} className="rounded-xl bg-navy-gradient px-3 py-2 text-sm font-semibold text-primary-foreground shadow-soft hover:opacity-90">Confirm</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Total portfolio line */}
      <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
        <div className="flex items-center gap-2">
          <LineIcon className="h-4 w-4 text-muted-foreground" />
          <p className="text-sm font-semibold">Total portfolio value (months 1 → 360)</p>
        </div>
        <div className="mt-3 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={projection.series} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="oklch(0.55 0.12 175)" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="oklch(0.55 0.12 175)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} ticks={[1, 60, 120, 180, 240, 300, 360]} tickFormatter={(v) => `${Math.round(v / 12)}y`} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} tickFormatter={(v) => `${(v / 1_000_000).toFixed(0)}M`} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number, n) => [fmtVND(v), n]} labelFormatter={(l) => `Month ${l} (Year ${(Number(l) / 12).toFixed(1)})`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine x={PHASE1_MONTHS} stroke="oklch(0.78 0.15 75)" strokeDasharray="3 3" label={{ value: "End of contributions", fontSize: 10, fill: "oklch(0.78 0.15 75)" }} />
              <Area type="monotone" dataKey="total" name="Portfolio" stroke="oklch(0.55 0.12 175)" strokeWidth={3} fill="url(#totalGrad)" />
              <Line type="monotone" dataKey="contributed" name="Total contributed (no growth)" stroke="oklch(0.78 0.15 75)" strokeWidth={2} strokeDasharray="5 4" dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Stacked area per stock */}
      <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
        <p className="text-sm font-semibold">Contribution by stock (stacked)</p>
        <div className="mt-3 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={projection.series} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} ticks={[1, 60, 120, 180, 240, 300, 360]} tickFormatter={(v) => `${Math.round(v / 12)}y`} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} tickFormatter={(v) => `${(v / 1_000_000).toFixed(0)}M`} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number, n) => [fmtVND(v), n]} labelFormatter={(l) => `Year ${(Number(l) / 12).toFixed(1)}`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {projection.stocks.map((s) => (
                <Area key={s.cfg.ticker} type="monotone" dataKey={s.cfg.ticker} stackId="1" stroke={s.color} fill={s.color} fillOpacity={0.7} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monthly contribution bar (phase 1 only) */}
      <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
        <p className="text-sm font-semibold">Monthly contribution (Phase 1 · first 5 years)</p>
        <div className="mt-3 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={projection.contributionSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} tickFormatter={(v) => `M${v}`} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => [fmtVND(v), "Contribution"]} />
              <Bar dataKey="contribution" fill="oklch(0.86 0.13 165)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
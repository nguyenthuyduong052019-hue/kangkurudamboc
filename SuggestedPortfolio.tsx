import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ArrowUpRight, TrendingUp } from "lucide-react";

export type StockPick = {
  ticker: string;
  company: string;
  sector: string;
  allocation: number; // percent
  thesis: string;
  ytd: number; // % YTD return
  color: string;
};

export const SUGGESTED_PICKS: StockPick[] = [
  {
    ticker: "FPT",
    company: "FPT Corporation",
    sector: "Technology",
    allocation: 30,
    thesis: "Vietnam's leading tech & IT services exporter — durable growth from global software outsourcing.",
    ytd: 24.6,
    color: "oklch(0.55 0.12 175)",
  },
  {
    ticker: "VCB",
    company: "Vietcombank",
    sector: "Banking",
    allocation: 25,
    thesis: "Largest, highest-quality state-owned bank — low NPL ratio and strong deposit franchise.",
    ytd: 12.1,
    color: "oklch(0.32 0.05 255)",
  },
  {
    ticker: "HPG",
    company: "Hoa Phat Group",
    sector: "Steel & Materials",
    allocation: 15,
    thesis: "Top steelmaker in SE Asia — cyclical exposure to public infrastructure & real-estate recovery.",
    ytd: 8.7,
    color: "oklch(0.78 0.15 75)",
  },
  {
    ticker: "VNM",
    company: "Vinamilk",
    sector: "Consumer Staples",
    allocation: 15,
    thesis: "Defensive cash-cow dairy leader with strong dividends — anchors the portfolio in volatile markets.",
    ytd: 6.2,
    color: "oklch(0.86 0.13 165)",
  },
  {
    ticker: "MWG",
    company: "Mobile World Group",
    sector: "Retail",
    allocation: 15,
    thesis: "Vietnam's largest modern retailer — turnaround in Bach Hoa Xanh grocery chain a key catalyst.",
    ytd: 18.4,
    color: "oklch(0.62 0.18 25)",
  },
];

export function SuggestedPortfolio() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <div className="grid gap-10 lg:grid-cols-5 lg:items-center">
        <div className="lg:col-span-2">
          <p className="text-sm font-medium text-mint">Suggested allocation</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Diversified portfolio. <span className="text-gradient-mint">Optimized.</span>
          </h2>
          <p className="mt-3 text-muted-foreground">
            A balanced allocation for business cash reserves — diversified across sectors to reduce risk while maintaining liquidity. Use it inside the simulator before deploying real capital.
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-3 py-1.5 text-xs text-muted-foreground">
            <TrendingUp className="h-3.5 w-3.5 text-success" />
            <span>Blended YTD return: <span className="font-semibold text-foreground">+15.1%</span></span>
          </div>

          <div className="mt-6 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={SUGGESTED_PICKS}
                  dataKey="allocation"
                  nameKey="ticker"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                  stroke="none"
                >
                  {SUGGESTED_PICKS.map((p) => (
                    <Cell key={p.ticker} fill={p.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.91 0.012 250)", fontSize: 12 }}
                  formatter={(v: number, _n, ctx) => [`${v}%`, (ctx as any)?.payload?.ticker]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid gap-3 lg:col-span-3">
          {SUGGESTED_PICKS.map((p) => (
            <div
              key={p.ticker}
              className="group flex items-center gap-4 rounded-2xl border border-border/60 bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
            >
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                style={{ background: p.color }}
              >
                {p.ticker}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate text-sm font-semibold">{p.company}</p>
                  <span className="shrink-0 text-xs text-muted-foreground">{p.sector}</span>
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{p.thesis}</p>
              </div>
              <div className="text-right">
                <p className="text-base font-semibold tabular-nums">{p.allocation}%</p>
                <p className="inline-flex items-center text-xs font-medium text-success">
                  <ArrowUpRight className="h-3 w-3" /> {p.ytd}%
                </p>
              </div>
            </div>
          ))}

          <p className="mt-2 text-xs text-muted-foreground">
            Market-cap and sector-based suggestion for business treasury management. Not investment advice.
          </p>
        </div>
      </div>
    </section>
  );
}
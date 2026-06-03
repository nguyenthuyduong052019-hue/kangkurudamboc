import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { StockTrade } from "@/components/dashboard/StockTrade";
import { Portfolio } from "@/components/dashboard/Portfolio";
import { useFinance, fmtVND, STOCKS, finance } from "@/lib/finance-store";
import { TrendingUp, TrendingDown, RotateCcw, LineChart as LineIcon, RefreshCw, Coins, DollarSign } from "lucide-react";
import { useMemo, useState } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLiveMarket } from "@/hooks/use-live-market";

export const Route = createFileRoute("/simulator")({
  head: () => ({
    meta: [
      { title: "Stock Simulator — finly" },
      { name: "description", content: "Practice investing in Vietnamese stocks with ₫100,000,000 of virtual money. Risk-free learning." },
    ],
  }),
  component: SimulatorPage,
});

// Deterministic seeded series so each ticker has a stable chart.
function priceSeries(ticker: string, last: number, days = 60) {
  let seed = 0;
  for (const c of ticker) seed = (seed * 31 + c.charCodeAt(0)) % 100000;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const out: { d: string; price: number }[] = [];
  let p = last * 0.85;
  for (let i = 0; i < days; i++) {
    const drift = (last - p) * 0.04;
    p = Math.max(1000, p + drift + (rnd() - 0.48) * last * 0.025);
    out.push({ d: `D-${days - i}`, price: Math.round(p) });
  }
  out[out.length - 1].price = last;
  return out;
}

function SimulatorPage() {
  const { cash, holdings } = useFinance();
  const live = useLiveMarket();
  const tickers = Object.keys(STOCKS);
  const [selected, setSelected] = useState<string>("FPT");
  const meta = STOCKS[selected];
  const series = useMemo(() => priceSeries(selected, meta.last), [selected, meta.last]);
  const first = series[0].price;
  const change = meta.last - first;
  const changePct = (change / first) * 100;
  const up = change >= 0;

  return (
    <div className="min-h-screen">
      <Header />
      <section className="bg-hero">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft">
                <LineIcon className="h-3.5 w-3.5 text-mint" /> Stock Simulator · Vietnam
              </span>
              <h1 className="mt-4 text-4xl font-semibold tracking-tight">Practice with ₫100M virtual cash.</h1>
              <p className="mt-2 max-w-xl text-muted-foreground">Buy and sell real Vietnamese tickers with simulated money. Zero risk, real learning.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl border border-border/60 bg-card px-4 py-2 text-right shadow-soft">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Available cash</p>
                <p className="text-lg font-bold tabular-nums">{fmtVND(cash)}</p>
              </div>
              <button onClick={() => { if (confirm("Reset simulator data?")) finance.reset(); }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border/60 bg-card px-3 py-2 text-xs hover:bg-accent">
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-10">
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            {/* Live FX & Gold */}
            <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">Live rates · VND</p>
                <p className="text-[11px] text-muted-foreground">
                  {live.loading && !live.updatedAt
                    ? "Đang tải…"
                    : live.error
                      ? `Lỗi: ${live.error}`
                      : `Cập nhật ${live.updatedAt ? new Date(live.updatedAt).toLocaleString("vi-VN") : "—"}`}
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-mint" />
                    <p className="text-xs font-semibold">USD / VND</p>
                  </div>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {live.usdVnd ? fmtVND(Math.round(live.usdVnd)) : "—"}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Tỷ giá quốc tế (open.er-api)</p>
                </div>
                <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                  <div className="flex items-center gap-2">
                    <Coins className="h-4 w-4 text-mint" />
                    <p className="text-xs font-semibold">Vàng miếng SJC · /tael</p>
                  </div>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {live.sjcSellPerLuong
                      ? fmtVND(live.sjcSellPerLuong)
                      : live.goldVndPerLuong
                        ? fmtVND(live.goldVndPerLuong)
                        : "—"}
                    <span className="ml-1 text-[10px] font-normal text-muted-foreground">bán ra</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {live.sjcBuyPerLuong ? `Mua vào: ${fmtVND(live.sjcBuyPerLuong)}` : "—"}
                    {live.goldUpdatedAt
                      ? ` · ${new Date(live.goldUpdatedAt).toLocaleString("vi-VN")}`
                      : ""}
                  </p>
                </div>
              </div>
            </div>

            {/* Watchlist */}
            <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">Watchlist · VN30</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
                    <RefreshCw className={`h-3 w-3 ${live.loading ? "animate-spin" : ""}`} /> Live
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {tickers.length} mã · {live.updatedAt ? new Date(live.updatedAt).toLocaleString("vi-VN") : "—"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {tickers.map((t) => {
                  const m = STOCKS[t];
                  const s = priceSeries(t, m.last, 14);
                  const up = m.last >= s[0].price;
                  const pct = ((m.last - s[0].price) / s[0].price) * 100;
                  return (
                    <button key={t} onClick={() => setSelected(t)}
                      className={`rounded-xl border p-3 text-left transition-colors ${selected === t ? "border-foreground bg-accent" : "border-border/60 hover:bg-accent/50"}`}>
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold">{t}</p>
                        <span className={`inline-flex items-center text-[10px] font-semibold ${up ? "text-success" : "text-warning"}`}>
                          {up ? <TrendingUp className="mr-0.5 h-3 w-3" /> : <TrendingDown className="mr-0.5 h-3 w-3" />}
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{m.name}</p>
                      <p className="mt-1 text-xs font-semibold tabular-nums">{fmtVND(m.last)}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chart */}
            <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">{meta.sector}</p>
                  <h2 className="text-xl font-bold tracking-tight">{selected} · {meta.name}</h2>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold tabular-nums">{fmtVND(meta.last)}</p>
                  <p className={`text-xs font-semibold ${up ? "text-success" : "text-warning"}`}>
                    {up ? "+" : ""}{fmtVND(change)} ({changePct.toFixed(2)}%) · 60d
                  </p>
                </div>
              </div>
              <div className="mt-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="simFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--mint, 160 70% 65%))" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="hsl(var(--mint, 160 70% 65%))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="d" tick={{ fontSize: 10 }} hide />
                    <YAxis tick={{ fontSize: 10 }} domain={["dataMin", "dataMax"]} width={70} tickFormatter={(v) => fmtVND(v)} />
                    <Tooltip formatter={(v: number) => fmtVND(v)} contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))" }} />
                    <Area type="monotone" dataKey="price" stroke={meta.color} fill="url(#simFill)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <Portfolio />
          </div>

          <div className="space-y-5">
            <StockTrade />
            <div className="rounded-2xl border border-dashed border-border/60 bg-card/50 p-5 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Simulator rules</p>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                <li>You start with ₫100,000,000 virtual cash.</li>
                <li>Prices reflect last close — no real-time fills.</li>
                <li>No leverage, no shorting — long only.</li>
                <li>Holdings sync with your dashboard portfolio.</li>
              </ul>
              <p className="mt-3">Educational only — not financial advice.</p>
            </div>
          </div>
        </div>

        {holdings.length === 0 && (
          <p className="mt-8 text-center text-sm text-muted-foreground">Place your first trade above to start your portfolio.</p>
        )}
      </section>
      <Footer />
    </div>
  );
}
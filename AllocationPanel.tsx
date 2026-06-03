import { useState } from "react";
import { PieChart as PieIcon, ArrowRightLeft, ArrowLeftRight, Wallet, RefreshCw, Coins, DollarSign } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  useFinance, finance, fmtVND, formatVNDInput, parseVNDInput,
  monthLabel, activeMonthKeys, cashAtMonthEnd,
  type AllocationKey, type AssetKey,
} from "@/lib/finance-store";
import { useLiveMarket, refreshLiveMarket } from "@/hooks/use-live-market";

const META: Record<AllocationKey, { label: string; emoji: string; color: string }> = {
  cash:    { label: "Cash",     emoji: "💵", color: "oklch(0.7 0.05 250)"  },
  savings: { label: "Savings",  emoji: "🐖", color: "oklch(0.86 0.13 165)" },
  gold:    { label: "Gold",     emoji: "🥇", color: "oklch(0.82 0.16 85)"  },
  usd:     { label: "USD",      emoji: "💲", color: "oklch(0.6 0.13 145)"  },
  stocks:  { label: "Stocks",   emoji: "📈", color: "oklch(0.55 0.12 175)" },
  other:   { label: "Other",    emoji: "✨", color: "oklch(0.7 0.05 295)"  },
};

const NON_CASH_NON_STOCK: AssetKey[] = ["savings", "gold", "usd", "other"];

export function AllocationPanel({ month, onMonthChange }: { month: string; onMonthChange: (k: string) => void }) {
  const state = useFinance();
  const {
    assetBalances, assetGrowth, allocation, actualHoldings, stockConfigs,
    investmentLog, assetUnits, assetInvested, priceOverrides, priceLog,
  } = state;
  const live = useLiveMarket();
  const cashForMonth = cashAtMonthEnd(state, month);
  const keys = activeMonthKeys(state, 12);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [flash, setFlash] = useState<{ ok: boolean; msg: string } | null>(null);

  // Effective prices — CUSTOMER perspective (you are the customer of the shop).
  // Customer BUY  = shop SELL (the higher price you pay to acquire gold).
  // Customer SELL = shop BUY  (the lower price the shop pays you).
  const liveGoldBuy = live.sjcSellPerLuong ?? live.goldVndPerLuong ?? null;
  const liveGoldSell = live.sjcBuyPerLuong ?? null;
  const liveUsd = live.usdVnd ? Math.round(live.usdVnd) : null;
  const effGoldBuy = priceOverrides.goldBuy ?? liveGoldBuy ?? 0;
  const effGoldSell = priceOverrides.goldSell ?? liveGoldSell ?? 0;
  const effUsd = priceOverrides.usdVnd ?? liveUsd ?? 0;

  // Local controlled inputs for the rate editor (string for typing).
  const [goldBuyInput, setGoldBuyInput] = useState<string>("");
  const [goldSellInput, setGoldSellInput] = useState<string>("");
  const [usdInput, setUsdInput] = useState<string>("");
  const [buyAmt, setBuyAmt] = useState<{ gold: string; usd: string }>({ gold: "", usd: "" });
  const [sellAmt, setSellAmt] = useState<{ gold: string; usd: string }>({ gold: "", usd: "" });

  const goldBuyVal = parseVNDInput(goldBuyInput) || effGoldBuy;
  const goldSellVal = parseVNDInput(goldSellInput) || effGoldSell;
  const usdVal = parseVNDInput(usdInput) || effUsd;

  const flashFor = (ok: boolean, msg: string) => { setFlash({ ok, msg }); setTimeout(() => setFlash(null), 2800); };

  const applyGoldPrices = () => {
    if (goldBuyVal <= 0 || goldSellVal <= 0) { flashFor(false, "Enter valid gold prices."); return; }
    const res = finance.setGoldPrices(goldBuyVal, goldSellVal);
    if (res.ok) {
      flashFor(true, `Gold prices updated. Holdings revalued at ${fmtVND(Math.round(assetUnits.gold * goldSellVal))}.`);
      setGoldBuyInput(""); setGoldSellInput("");
    } else flashFor(false, res.error || "Failed");
  };
  const applyUsdRate = () => {
    if (usdVal <= 0) { flashFor(false, "Enter a valid USD rate."); return; }
    const res = finance.setUsdRate(usdVal);
    if (res.ok) {
      flashFor(true, `USD rate updated. Holdings revalued at ${fmtVND(Math.round(assetUnits.usd * usdVal))}.`);
      setUsdInput("");
    } else flashFor(false, res.error || "Failed");
  };
  const doBuyGold = () => {
    const amt = parseVNDInput(buyAmt.gold);
    if (amt <= 0) { flashFor(false, "Enter VND amount to buy gold."); return; }
    if (goldBuyVal <= 0 || goldSellVal <= 0) { flashFor(false, "Set gold prices first."); return; }
    const res = finance.buyGoldWithCash(amt, goldBuyVal, goldSellVal, month);
    if (res.ok) { flashFor(true, `Bought ${(amt / goldBuyVal).toFixed(4)} tael of gold.`); setBuyAmt((b) => ({ ...b, gold: "" })); }
    else flashFor(false, res.error || "Failed");
  };
  const doBuyUsd = () => {
    const amt = parseVNDInput(buyAmt.usd);
    if (amt <= 0) { flashFor(false, "Enter VND amount to buy USD."); return; }
    if (usdVal <= 0) { flashFor(false, "Set USD rate first."); return; }
    const res = finance.buyUsdWithCash(amt, usdVal, month);
    if (res.ok) { flashFor(true, `Bought $${(amt / usdVal).toFixed(2)}.`); setBuyAmt((b) => ({ ...b, usd: "" })); }
    else flashFor(false, res.error || "Failed");
  };
  const doSellGold = () => {
    const taels = parseFloat(sellAmt.gold);
    if (!(taels > 0)) { flashFor(false, "Enter taels to sell."); return; }
    if (goldSellVal <= 0) { flashFor(false, "Set gold sell price first."); return; }
    const res = finance.sellGold(taels, goldSellVal, month);
    if (res.ok) { flashFor(true, `Sold ${taels.toFixed(4)} tael → ${fmtVND(Math.round(taels * goldSellVal))}.`); setSellAmt((s) => ({ ...s, gold: "" })); }
    else flashFor(false, res.error || "Failed");
  };
  const doSellUsd = () => {
    const usd = parseFloat(sellAmt.usd);
    if (!(usd > 0)) { flashFor(false, "Enter USD to sell."); return; }
    if (usdVal <= 0) { flashFor(false, "Set USD rate first."); return; }
    const res = finance.sellUsd(usd, usdVal, month);
    if (res.ok) { flashFor(true, `Sold $${usd.toFixed(2)} → ${fmtVND(Math.round(usd * usdVal))}.`); setSellAmt((s) => ({ ...s, usd: "" })); }
    else flashFor(false, res.error || "Failed");
  };

  // Fetch fresh live prices and write a "live-sync" price-update record.
  const useLivePrices = async (which: "gold" | "usd") => {
    try {
      const r = await fetch("/api/public/market", { cache: "no-store" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json() as {
        sjcBuyPerLuong?: number | null;
        sjcSellPerLuong?: number | null;
        goldVndPerLuong?: number | null;
        usdVnd?: number | null;
      };
      if (which === "gold") {
        // Customer perspective swap (see effective price comment above).
        const buy = j.sjcSellPerLuong ?? j.goldVndPerLuong ?? 0;
        const sell = j.sjcBuyPerLuong ?? 0;
        if (buy <= 0 || sell <= 0) { flashFor(false, "Live gold price unavailable."); return; }
        const before = { buy: priceOverrides.goldBuy, sell: priceOverrides.goldSell };
        const res = finance.setGoldPrices(buy, sell, "live-sync");
        if (!res.ok) { flashFor(false, res.error || "Failed"); return; }
        setGoldBuyInput(""); setGoldSellInput("");
        flashFor(true, `Live gold synced — Buy ${before.buy ? fmtVND(before.buy) : "—"}→${fmtVND(Math.round(buy))}, Sell ${before.sell ? fmtVND(before.sell) : "—"}→${fmtVND(Math.round(sell))}.`);
      } else {
        const rate = j.usdVnd ? Math.round(j.usdVnd) : 0;
        if (rate <= 0) { flashFor(false, "Live USD rate unavailable."); return; }
        const before = priceOverrides.usdVnd;
        const res = finance.setUsdRate(rate, "live-sync");
        if (!res.ok) { flashFor(false, res.error || "Failed"); return; }
        setUsdInput("");
        flashFor(true, `Live USD synced — ${before ? fmtVND(before) : "—"}→${fmtVND(rate)}.`);
      }
    } catch (e) {
      flashFor(false, e instanceof Error ? e.message : "Failed to fetch live prices");
    }
  };

  const stocksValue = Object.entries(actualHoldings).reduce((s, [t, sh]) => {
    const cfg = stockConfigs.find((c) => c.ticker === t);
    return s + (cfg ? cfg.price * sh : 0);
  }, 0);

  // Live-revalued gold/usd values reflected in the allocation table.
  const goldLiveValue = assetUnits.gold > 0 && effGoldSell > 0
    ? Math.round(assetUnits.gold * effGoldSell)
    : assetBalances.gold;
  const usdLiveValue = assetUnits.usd > 0 && effUsd > 0
    ? Math.round(assetUnits.usd * effUsd)
    : assetBalances.usd;

  const actualByKey: Record<AllocationKey, number> = {
    cash: cashForMonth, savings: assetBalances.savings, gold: goldLiveValue,
    usd: usdLiveValue, other: assetBalances.other, stocks: stocksValue,
  };
  const total = (Object.keys(actualByKey) as AllocationKey[]).reduce((s, k) => s + actualByKey[k], 0);

  const allocate = (k: AssetKey) => {
    const amt = parseVNDInput(amounts[k] || "0");
    if (amt <= 0) { setFlash({ ok: false, msg: "Enter an amount first." }); return; }
    const res = finance.allocateCashToAsset(k, amt, month);
    if (res.ok) {
      setFlash({ ok: true, msg: `Allocated ${fmtVND(amt)} → ${META[k].label}` });
      setAmounts((a) => ({ ...a, [k]: "" }));
    } else setFlash({ ok: false, msg: res.error || "Failed" });
    setTimeout(() => setFlash(null), 2500);
  };

  const deallocate = (k: AssetKey) => {
    const amt = parseVNDInput(amounts[k] || "0");
    if (amt <= 0) { setFlash({ ok: false, msg: "Enter an amount first." }); return; }
    const res = finance.deallocateAssetToCash(k, amt, month);
    if (res.ok) {
      setFlash({ ok: true, msg: `Moved ${fmtVND(amt)} ${META[k].label} → Cash` });
      setAmounts((a) => ({ ...a, [k]: "" }));
    } else setFlash({ ok: false, msg: res.error || "Failed" });
    setTimeout(() => setFlash(null), 2500);
  };

  const pieData = (Object.keys(META) as AllocationKey[])
    .filter((k) => actualByKey[k] > 0)
    .map((k) => ({ name: META[k].label, value: actualByKey[k], color: META[k].color }));

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
          <PieIcon className="h-4 w-4 text-navy-deep" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">Actual Asset Allocation</p>
          <p className="text-sm font-semibold">Allocate cash to assets — {monthLabel(month)}</p>
        </div>
        <select value={month} onChange={(e) => onMonthChange(e.target.value)}
          className="rounded-xl border border-border/60 bg-background px-3 py-1.5 text-xs outline-none">
          {keys.map((k) => <option key={k} value={k}>{monthLabel(k)}</option>)}
        </select>
      </div>

      {/* Live FX & Gold rates */}
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-border/60 bg-background/60 p-2.5">
          <div className="flex items-center gap-1.5">
            <DollarSign className="h-3.5 w-3.5 text-mint" />
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">USD / VND</p>
          </div>
          <p className="mt-0.5 text-sm font-bold tabular-nums">
            {live.usdVnd ? fmtVND(Math.round(live.usdVnd)) : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-border/60 bg-background/60 p-2.5">
          <div className="flex items-center gap-1.5">
            <Coins className="h-3.5 w-3.5 text-mint" />
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">SJC · /tael</p>
          </div>
          {/* Customer perspective: you BUY at shop's sell, you SELL at shop's buy. */}
          <p className="mt-0.5 text-sm font-bold tabular-nums">
            {liveGoldBuy ? fmtVND(liveGoldBuy) : "—"}
            <span className="ml-1 text-[9px] font-normal text-muted-foreground">buy</span>
          </p>
          {liveGoldSell && (
            <p className="text-[9px] text-muted-foreground">Sell: {fmtVND(liveGoldSell)}</p>
          )}
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border/60 bg-background/60 p-2.5">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">Realtime · SSI</p>
            <p className="truncate text-[10px] text-muted-foreground">
              {live.updatedAt ? new Date(live.updatedAt).toLocaleString("en-US") : "—"}
            </p>
          </div>
          <button
            onClick={() => refreshLiveMarket()}
            className="inline-flex items-center gap-1 rounded-lg bg-accent px-2 py-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground"
            title="Refresh"
          >
            <RefreshCw className={`h-3 w-3 ${live.loading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-xl bg-mint-gradient/30 p-3">
        <Wallet className="h-4 w-4 text-navy-deep" />
        <div>
          <p className="text-[10px] uppercase text-muted-foreground">Cash available — {monthLabel(month)}</p>
          <p className="text-lg font-bold tabular-nums">{fmtVND(cashForMonth)}</p>
        </div>
        <p className="ml-auto text-[10px] text-muted-foreground">Allocate cash below to reach target %.</p>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_auto]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="px-2 py-2">Asset</th>
                <th className="px-2 py-2 text-right">Actual</th>
                <th className="px-2 py-2 text-right">%</th>
                <th className="px-2 py-2 text-right">Target %</th>
                <th className="px-2 py-2 text-right">Need</th>
                <th className="px-2 py-2 text-right">Growth / yr</th>
                <th className="px-2 py-2">Allocate cash →</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {(Object.keys(META) as AllocationKey[]).map((k) => {
                const actual = actualByKey[k];
                const actualPct = total > 0 ? (actual / total) * 100 : 0;
                const target = allocation[k] || 0;
                const goalAmt = (total * target) / 100;
                const gap = goalAmt - actual;
                return (
                  <tr key={k}>
                    <td className="px-2 py-2">
                      <span className="mr-1">{META[k].emoji}</span>
                      <span className="font-medium">{META[k].label}</span>
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">{fmtVND(actual)}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{actualPct.toFixed(1)}%</td>
                    <td className="px-2 py-2 text-right">
                      <input type="number" min={0} max={100} step={1} value={target}
                        onChange={(e) => finance.setAllocation({ ...allocation, [k]: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)) })}
                        className="w-14 rounded-md bg-accent px-1.5 py-1 text-right text-xs tabular-nums outline-none" />
                      <span className="ml-0.5 text-[10px] text-muted-foreground">%</span>
                    </td>
                    <td className={`px-2 py-2 text-right text-xs tabular-nums ${Math.abs(gap) < 1000 ? "text-muted-foreground" : gap > 0 ? "text-warning" : "text-success"}`}>
                      {Math.abs(gap) < 1000 ? "On target" : (gap > 0 ? `+${fmtVND(gap)}` : fmtVND(gap))}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {k === "stocks" || k === "cash" ? (
                        <span className="text-[10px] text-muted-foreground">{k === "stocks" ? "per ticker" : "—"}</span>
                      ) : (
                        <>
                          <input type="number" step="0.1" value={+(assetGrowth[k as AssetKey] * 100).toFixed(2)}
                            onChange={(e) => finance.setAssetGrowth(k as AssetKey, (parseFloat(e.target.value) || 0) / 100)}
                            className="w-16 rounded-md bg-accent px-1.5 py-1 text-right text-xs tabular-nums outline-none" />
                          <span className="ml-0.5 text-[10px] text-muted-foreground">%</span>
                        </>
                      )}
                    </td>
                    <td className="px-2 py-2">
                      {k === "cash" ? (
                        <span className="text-[10px] text-muted-foreground">source</span>
                      ) : k === "stocks" ? (
                        <a href="#investments" onClick={(e) => { e.preventDefault(); document.getElementById("stocks-section")?.scrollIntoView({ behavior: "smooth" }); }}
                          className="text-[11px] text-primary underline">Buy stocks</a>
                      ) : k === "gold" || k === "usd" ? (
                        <a href="#trading-desk"
                          onClick={(e) => { e.preventDefault(); document.getElementById("trading-desk")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                          className="text-[11px] text-primary underline">Go to Trading Desk →</a>
                      ) : (
                        <div className="flex items-center gap-1">
                          <input value={amounts[k] || ""} onChange={(e) => setAmounts((a) => ({ ...a, [k]: formatVNDInput(e.target.value) }))}
                            inputMode="numeric" placeholder="VND"
                            className="w-24 rounded-md bg-accent px-2 py-1 text-right text-xs tabular-nums outline-none" />
                          <button onClick={() => allocate(k as AssetKey)} disabled={cashForMonth <= 0}
                            title="Cash → asset"
                            className="inline-flex items-center gap-1 rounded-lg bg-success/15 px-2 py-1 text-[11px] font-semibold text-success hover:bg-success/25 disabled:opacity-50">
                            <ArrowRightLeft className="h-3 w-3" />
                          </button>
                          <button onClick={() => deallocate(k as AssetKey)} disabled={(assetBalances[k as AssetKey] || 0) <= 0}
                            title="Asset → cash"
                            className="inline-flex items-center gap-1 rounded-lg bg-warning/15 px-2 py-1 text-[11px] font-semibold text-warning hover:bg-warning/25 disabled:opacity-50">
                            <ArrowLeftRight className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {flash && (
            <div className={`mt-2 rounded-lg border px-3 py-2 text-xs ${flash.ok ? "border-success/30 bg-success/10 text-success" : "border-warning/30 bg-warning/10 text-warning"}`}>{flash.msg}</div>
          )}
        </div>
        <div className="flex flex-col items-center justify-center">
          <div className="h-44 w-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" innerRadius={48} outerRadius={74} stroke="none">
                  {pieData.map((p) => <Cell key={p.name} fill={p.color} />)}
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
          <p className="mt-1 text-[10px] uppercase text-muted-foreground">Total {fmtVND(total)}</p>
        </div>
      </div>

      <p className="mt-3 text-[10px] text-muted-foreground">
        Recommendation: allocate cash into rows showing a positive <span className="font-semibold text-warning">need</span> to close the gap toward your target %.
      </p>
      <p className="mt-1 text-[10px] text-muted-foreground">
        Hint to remove non-cash funds back: edit the asset balance directly via the table (number editor). To deduct savings/gold/usd/other manually use the Settings reset.
      </p>
      {NON_CASH_NON_STOCK.map((k) => (
        <input key={k} type="hidden" value={assetBalances[k]} readOnly />
      ))}

      {/* === Gold & USD Trading Desk === */}
      <div id="trading-desk" className="mt-6 scroll-mt-24 rounded-2xl border border-border/60 bg-background/60 p-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-mint-gradient">
            <Coins className="h-4 w-4 text-navy-deep" />
          </span>
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Gold & USD Trading Desk</p>
            <p className="text-[11px] text-muted-foreground">
              Edit rates to revalue holdings instantly. Buys deduct cash and add units at the current buy price.
            </p>
          </div>
        </div>

        {/* Rate inputs */}
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-border/60 bg-card p-3">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">Gold Buy Price (you pay) · VND/tael</p>
            <input
              value={goldBuyInput || (effGoldBuy ? effGoldBuy.toLocaleString("en-US") : "")}
              onChange={(e) => {
                const formatted = formatVNDInput(e.target.value);
                setGoldBuyInput(formatted);
                const buy = parseVNDInput(formatted);
                if (buy > 0 && (goldSellVal > 0)) finance.previewGoldPrices(buy, goldSellVal);
              }}
              inputMode="numeric" placeholder="e.g. 14,380,000"
              className="mt-1 w-full rounded-md bg-accent px-2 py-1.5 text-sm font-semibold tabular-nums outline-none"
            />
            <p className="mt-1 text-[10px] text-muted-foreground">Live: {liveGoldBuy ? fmtVND(liveGoldBuy) : "—"}</p>
          </div>
          <div className="rounded-xl border border-border/60 bg-card p-3">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">Gold Sell Price (you receive) · VND/tael</p>
            <input
              value={goldSellInput || (effGoldSell ? effGoldSell.toLocaleString("en-US") : "")}
              onChange={(e) => {
                const formatted = formatVNDInput(e.target.value);
                setGoldSellInput(formatted);
                const sell = parseVNDInput(formatted);
                if (sell > 0 && goldBuyVal > 0) finance.previewGoldPrices(goldBuyVal, sell);
              }}
              inputMode="numeric" placeholder="e.g. 14,580,000"
              className="mt-1 w-full rounded-md bg-accent px-2 py-1.5 text-sm font-semibold tabular-nums outline-none"
            />
            <p className="mt-1 text-[10px] text-muted-foreground">Live: {liveGoldSell ? fmtVND(liveGoldSell) : "—"}</p>
          </div>
          <div className="rounded-xl border border-border/60 bg-card p-3">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">USD / VND</p>
            <input
              value={usdInput || (effUsd ? effUsd.toLocaleString("en-US") : "")}
              onChange={(e) => {
                const formatted = formatVNDInput(e.target.value);
                setUsdInput(formatted);
                const r = parseVNDInput(formatted);
                if (r > 0) finance.previewUsdRate(r);
              }}
              inputMode="numeric" placeholder="e.g. 25,460"
              className="mt-1 w-full rounded-md bg-accent px-2 py-1.5 text-sm font-semibold tabular-nums outline-none"
            />
            <p className="mt-1 text-[10px] text-muted-foreground">Live: {liveUsd ? fmtVND(liveUsd) : "—"}</p>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap gap-2">
          <button onClick={applyGoldPrices}
            className="rounded-lg bg-navy-gradient px-3 py-1.5 text-[11px] font-semibold text-primary-foreground shadow-soft hover:opacity-90">
            Log Gold Price Change
          </button>
          <button onClick={() => useLivePrices("gold")}
            className="inline-flex items-center gap-1 rounded-lg border border-mint/40 bg-mint/10 px-3 py-1.5 text-[11px] font-semibold text-mint hover:bg-mint/20">
            <RefreshCw className="h-3 w-3" /> Use Live Gold Price
          </button>
          <button onClick={applyUsdRate}
            className="rounded-lg bg-navy-gradient px-3 py-1.5 text-[11px] font-semibold text-primary-foreground shadow-soft hover:opacity-90">
            Log USD Rate Change
          </button>
          <button onClick={() => useLivePrices("usd")}
            className="inline-flex items-center gap-1 rounded-lg border border-mint/40 bg-mint/10 px-3 py-1.5 text-[11px] font-semibold text-mint hover:bg-mint/20">
            <RefreshCw className="h-3 w-3" /> Use Live USD Rate
          </button>
          <p className="self-center text-[10px] text-muted-foreground">
            Holdings revalue live as you type. Use the buttons to write a price-update record.
          </p>
        </div>

        {/* Buy actions */}
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-border/60 bg-card p-3">
            <p className="text-[11px] font-semibold">🥇 Buy Gold from cash</p>
            <p className="text-[10px] text-muted-foreground">Available cash · {fmtVND(cashForMonth)}</p>
            <div className="mt-2 flex items-center gap-2">
              <input value={buyAmt.gold} onChange={(e) => setBuyAmt((b) => ({ ...b, gold: formatVNDInput(e.target.value) }))}
                inputMode="numeric" placeholder="VND amount"
                className="flex-1 rounded-md bg-accent px-2 py-1.5 text-right text-sm tabular-nums outline-none" />
              <button onClick={doBuyGold} disabled={cashForMonth <= 0}
                className="rounded-lg bg-success/15 px-3 py-1.5 text-[11px] font-semibold text-success hover:bg-success/25 disabled:opacity-50">
                Buy
              </button>
            </div>
            <p className="mt-1 text-[10px] text-muted-foreground">
              → {goldBuyVal > 0 && parseVNDInput(buyAmt.gold) > 0
                ? `${(parseVNDInput(buyAmt.gold) / goldBuyVal).toFixed(4)} tael @ ${fmtVND(goldBuyVal)}/tael`
                : "Enter amount"}
            </p>
            <div className="mt-3 border-t border-border/60 pt-2">
              <p className="text-[10px] text-muted-foreground">Holdings · {assetUnits.gold.toFixed(4)} tael</p>
              <div className="mt-1 flex items-center gap-2">
                <input value={sellAmt.gold} onChange={(e) => setSellAmt((s) => ({ ...s, gold: e.target.value.replace(/[^0-9.]/g, "") }))}
                  inputMode="decimal" placeholder="Taels to sell"
                  className="flex-1 rounded-md bg-accent px-2 py-1.5 text-right text-sm tabular-nums outline-none" />
                <button onClick={doSellGold} disabled={assetUnits.gold <= 0}
                  className="rounded-lg bg-warning/15 px-3 py-1.5 text-[11px] font-semibold text-warning hover:bg-warning/25 disabled:opacity-50">
                  Sell
                </button>
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                → {goldSellVal > 0 && parseFloat(sellAmt.gold) > 0
                  ? `Receive ${fmtVND(Math.round(parseFloat(sellAmt.gold) * goldSellVal))} @ ${fmtVND(goldSellVal)}/tael`
                  : "Enter taels"}
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-border/60 bg-card p-3">
            <p className="text-[11px] font-semibold">💲 Buy USD from cash</p>
            <p className="text-[10px] text-muted-foreground">Available cash · {fmtVND(cashForMonth)}</p>
            <div className="mt-2 flex items-center gap-2">
              <input value={buyAmt.usd} onChange={(e) => setBuyAmt((b) => ({ ...b, usd: formatVNDInput(e.target.value) }))}
                inputMode="numeric" placeholder="VND amount"
                className="flex-1 rounded-md bg-accent px-2 py-1.5 text-right text-sm tabular-nums outline-none" />
              <button onClick={doBuyUsd} disabled={cashForMonth <= 0}
                className="rounded-lg bg-success/15 px-3 py-1.5 text-[11px] font-semibold text-success hover:bg-success/25 disabled:opacity-50">
                Buy
              </button>
            </div>
            <p className="mt-1 text-[10px] text-muted-foreground">
              → {usdVal > 0 && parseVNDInput(buyAmt.usd) > 0
                ? `$${(parseVNDInput(buyAmt.usd) / usdVal).toFixed(2)} @ ${fmtVND(usdVal)}/USD`
                : "Enter amount"}
            </p>
            <div className="mt-3 border-t border-border/60 pt-2">
              <p className="text-[10px] text-muted-foreground">Holdings · ${assetUnits.usd.toLocaleString("en-US", { maximumFractionDigits: 2 })}</p>
              <div className="mt-1 flex items-center gap-2">
                <input value={sellAmt.usd} onChange={(e) => setSellAmt((s) => ({ ...s, usd: e.target.value.replace(/[^0-9.]/g, "") }))}
                  inputMode="decimal" placeholder="USD to sell"
                  className="flex-1 rounded-md bg-accent px-2 py-1.5 text-right text-sm tabular-nums outline-none" />
                <button onClick={doSellUsd} disabled={assetUnits.usd <= 0}
                  className="rounded-lg bg-warning/15 px-3 py-1.5 text-[11px] font-semibold text-warning hover:bg-warning/25 disabled:opacity-50">
                  Sell
                </button>
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                → {usdVal > 0 && parseFloat(sellAmt.usd) > 0
                  ? `Receive ${fmtVND(Math.round(parseFloat(sellAmt.usd) * usdVal))} @ ${fmtVND(usdVal)}/USD`
                  : "Enter amount"}
              </p>
            </div>
          </div>
        </div>

        {/* Holdings table */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-border/60">
          <table className="w-full min-w-[640px] text-xs">
            <thead className="bg-accent/40 text-[10px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left">Asset</th>
                <th className="px-3 py-2 text-right">Units held</th>
                <th className="px-3 py-2 text-right">Invested (VND)</th>
                <th className="px-3 py-2 text-right">Current sell price</th>
                <th className="px-3 py-2 text-right">Current value</th>
                <th className="px-3 py-2 text-right">Unrealized P&L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {[
                {
                  key: "gold" as const, label: "Gold", emoji: "🥇",
                  units: assetUnits.gold, unitFmt: `${assetUnits.gold.toFixed(4)} tael`,
                  price: effGoldSell, priceFmt: effGoldSell ? `${fmtVND(effGoldSell)}/tael` : "—",
                  invested: assetInvested.gold,
                  value: Math.round(assetUnits.gold * effGoldSell),
                },
                {
                  key: "usd" as const, label: "USD", emoji: "💲",
                  units: assetUnits.usd, unitFmt: `$${assetUnits.usd.toLocaleString("en-US", { maximumFractionDigits: 2 })}`,
                  price: effUsd, priceFmt: effUsd ? `${fmtVND(effUsd)}/USD` : "—",
                  invested: assetInvested.usd,
                  value: Math.round(assetUnits.usd * effUsd),
                },
              ].map((r) => {
                const pnl = r.value - r.invested;
                const pnlPct = r.invested > 0 ? (pnl / r.invested) * 100 : 0;
                return (
                  <tr key={r.key}>
                    <td className="px-3 py-2"><span className="mr-1">{r.emoji}</span><span className="font-medium">{r.label}</span></td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.unitFmt}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtVND(r.invested)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{r.priceFmt}</td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmtVND(r.value)}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${pnl > 0 ? "text-success" : pnl < 0 ? "text-warning" : "text-muted-foreground"}`}>
                      {r.invested > 0 ? `${pnl >= 0 ? "+" : ""}${fmtVND(pnl)} (${pnlPct.toFixed(2)}%)` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Records log */}
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div className="rounded-xl border border-border/60 bg-card p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Transaction records (gold / usd)</p>
            {(() => {
              const txs = investmentLog.filter((e) => (e.kind === "allocation" || e.kind === "asset-sell") && (e.asset === "Gold" || e.asset === "USD"));
              if (txs.length === 0) return <p className="mt-2 text-[11px] text-muted-foreground">No trades yet.</p>;
              return (
                <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto text-[11px]">
                  {txs.slice(0, 30).map((e) => (
                    <li key={e.id} className="rounded-md bg-background/60 px-2 py-1.5">
                      <span className="text-muted-foreground">[{new Date(e.ts).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}]</span>{" "}
                      {e.kind === "asset-sell" ? (
                        <>
                          <span className="font-semibold text-warning">SELL {e.asset.toUpperCase()}:</span> {e.detail} → received {fmtVND(e.amount)}.
                        </>
                      ) : (
                        <>
                          <span className="font-semibold">BUY {e.asset.toUpperCase()}:</span> spent {fmtVND(e.amount)} → {e.detail}.
                        </>
                      )}
                      {(() => {
                        const held = e.unitsHeldAtTx;
                        if (held === undefined) return null;
                        const label = e.kind === "asset-sell" ? "remaining" : "Total held at time of transaction";
                        return e.asset === "Gold"
                          ? <> {label}: <span className="font-semibold">{held.toFixed(4)} tael</span>.</>
                          : <> {label}: <span className="font-semibold">${held.toLocaleString("en-US", { maximumFractionDigits: 2 })}</span>.</>;
                      })()}
                      {e.kind === "asset-sell" && e.realizedPnL !== undefined && (
                        <div className={`text-[10px] ${e.realizedPnL >= 0 ? "text-success" : "text-warning"}`}>
                          Realized P&L: {e.realizedPnL >= 0 ? "+" : ""}{fmtVND(e.realizedPnL)} (avg cost was {fmtVND(e.avgCostAtTx || 0)}/{e.asset === "Gold" ? "tael" : "USD"})
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              );
            })()}
          </div>
          <div className="rounded-xl border border-border/60 bg-card p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Price update records</p>
            {priceLog.length === 0 ? (
              <p className="mt-2 text-[11px] text-muted-foreground">No price changes yet.</p>
            ) : (
              <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto text-[11px]">
                {priceLog.slice(0, 30).map((e) => (
                  <li key={e.id} className="rounded-md bg-background/60 px-2 py-1.5">
                    <span className="text-muted-foreground">[{new Date(e.ts).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}]</span>{" "}
                    {e.source === "live-sync" && (
                      <span className="mr-1 rounded bg-mint/15 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-mint">Live sync</span>
                    )}
                    {e.asset === "gold" ? (
                      <>
                        <span className="font-semibold">GOLD PRICE UPDATED:</span>{" "}
                        Buy {e.buyBefore ? fmtVND(e.buyBefore) : "—"} → {fmtVND(e.buyAfter || 0)},{" "}
                        Sell {e.sellBefore ? fmtVND(e.sellBefore) : "—"} → {fmtVND(e.sellAfter || 0)}.{" "}
                        Revalued: {e.unitsHeld.toFixed(4)} tael × {fmtVND(e.sellAfter || 0)} ={" "}
                        <span className="font-semibold">{fmtVND(e.valueAfter)}</span>{" "}
                        <span className="text-muted-foreground">(was {fmtVND(e.valueBefore)})</span>.
                      </>
                    ) : (
                      <>
                        <span className="font-semibold">USD RATE UPDATED:</span>{" "}
                        {e.sellBefore ? fmtVND(e.sellBefore) : "—"} → {fmtVND(e.sellAfter || 0)}.{" "}
                        Revalued: ${e.unitsHeld.toLocaleString("en-US", { maximumFractionDigits: 2 })} × {fmtVND(e.sellAfter || 0)} ={" "}
                        <span className="font-semibold">{fmtVND(e.valueAfter)}</span>{" "}
                        <span className="text-muted-foreground">(was {fmtVND(e.valueBefore)})</span>.
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Allocation records */}
      <div className="mt-5 rounded-xl border border-border/60 bg-background/60 p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Allocation records</p>
        {investmentLog.filter((e) => e.kind === "allocation").length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">No allocations yet.</p>
        ) : (
          <ul className="mt-2 max-h-56 divide-y divide-border/60 overflow-y-auto">
            {investmentLog.filter((e) => e.kind === "allocation").slice(0, 30).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium">Cash → {e.asset}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {monthLabel(e.monthKey)} · {new Date(e.ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <p className="font-semibold tabular-nums text-warning">−{fmtVND(e.amount)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
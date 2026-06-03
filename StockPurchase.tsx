import { useMemo, useState } from "react";
import { TrendingUp, Plus, Trash2, ShoppingCart, Wallet, RefreshCw } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useFinance, finance, fmtVND, formatVNDInput, parseVNDInput, cashAtMonthEnd, monthLabel, currentMonthKey } from "@/lib/finance-store";
import { useLiveMarket, refreshLiveMarket } from "@/hooks/use-live-market";

export function StockPurchase({ month }: { month?: string }) {
  const state = useFinance();
  const { stockConfigs, holdings, investmentLog } = state;
  const monthKey = month || currentMonthKey();
  const cash = cashAtMonthEnd(state, monthKey);
  const tickers = useMemo(() => stockConfigs.map((s) => s.ticker), [stockConfigs]);
  const live = useLiveMarket(tickers);
  const [draft, setDraft] = useState({ ticker: "", name: "", price: "", growth: "" });
  const [buyOpen, setBuyOpen] = useState<{ ticker: string; price: number; name: string } | null>(null);
  const [qty, setQty] = useState("10");
  const [flash, setFlash] = useState<{ ok: boolean; msg: string } | null>(null);

  const submitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseVNDInput(draft.price);
    const growth = (parseFloat(draft.growth.replace(/[^\d.]/g, "")) || 0) / 100;
    if (!draft.ticker.trim() || !price) return;
    finance.addStockConfig({
      ticker: draft.ticker.trim().toUpperCase(),
      name: draft.name.trim() || draft.ticker.trim().toUpperCase(),
      price: Math.round(price), growth,
    });
    setDraft({ ticker: "", name: "", price: "", growth: "" });
  };

  const buy = () => {
    if (!buyOpen) return;
    const n = Math.max(0, parseInt(qty.replace(/\D/g, ""), 10) || 0);
    if (!n) return;
    const res = finance.buyStockWithCash(buyOpen.ticker, n, buyOpen.price, month);
    if (res?.ok) {
      setFlash({ ok: true, msg: `✅ Bought ${n} ${buyOpen.ticker} for ${fmtVND(n * buyOpen.price)}` });
      setBuyOpen(null); setQty("10");
    } else {
      setFlash({ ok: false, msg: `⚠️ ${res?.error ?? "Order failed"}` });
    }
    setTimeout(() => setFlash(null), 3000);
  };

  return (
    <div id="stocks-section" className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
          <TrendingUp className="h-4 w-4 text-navy-deep" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">Stock Purchases</p>
          <p className="text-sm font-semibold">Buy stocks with cash balance · giá realtime SSI</p>
        </div>
        <button
          onClick={() => refreshLiveMarket(tickers)}
          className="inline-flex items-center gap-1 rounded-lg bg-accent px-2 py-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground"
          title="Refresh prices"
        >
          <RefreshCw className={`h-3 w-3 ${live.loading ? "animate-spin" : ""}`} />
          {live.loading && !live.updatedAt ? "Đang tải…" : "Live"}
        </button>
        <div className="flex items-center gap-1.5 rounded-xl bg-accent px-3 py-1.5">
          <Wallet className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-[10px] uppercase text-muted-foreground">Cash · {monthLabel(monthKey)}</span>
          <span className="text-sm font-bold tabular-nums">{fmtVND(cash)}</span>
        </div>
      </div>

      <p className="mt-1 text-[10px] text-muted-foreground">
        Nguồn: SSI iBoard · Cập nhật{" "}
        {live.updatedAt ? new Date(live.updatedAt).toLocaleString("vi-VN") : "—"}
        {live.error ? ` · lỗi: ${live.error}` : ""}
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              <th className="px-2 py-2">Ticker</th>
              <th className="px-2 py-2">Name</th>
              <th className="px-2 py-2 text-right">Price</th>
              <th className="px-2 py-2 text-right">Growth / yr</th>
              <th className="px-2 py-2 text-right">Shares held</th>
              <th className="px-2 py-2 text-right">Value</th>
              <th className="px-2 py-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {stockConfigs.map((s) => {
              const held = holdings.find((h) => h.ticker === s.ticker)?.shares ?? 0;
              const value = held * s.price;
              return (
                <tr key={s.id}>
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
                    <input
                      type="number" step="0.1"
                      value={+(s.growth * 100).toFixed(2)}
                      onChange={(e) => finance.updateStockConfig(s.id, { growth: (parseFloat(e.target.value) || 0) / 100 })}
                      className="w-20 rounded-md bg-accent px-2 py-1 text-right text-xs tabular-nums outline-none"
                    />
                    <span className="ml-1 text-[10px] text-muted-foreground">%</span>
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">{held}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{fmtVND(value)}</td>
                  <td className="px-2 py-2 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      onClick={() => { setBuyOpen({ ticker: s.ticker, price: s.price, name: s.name }); setQty("10"); }}
                      disabled={cash < s.price}
                      className="inline-flex items-center gap-1 rounded-lg bg-success/15 px-2.5 py-1 text-[11px] font-semibold text-success hover:bg-success/25 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ShoppingCart className="h-3 w-3" /> {held > 0 ? "Buy more" : "Buy"}
                    </button>
                    <button onClick={() => finance.removeStockConfig(s.id)} className="text-muted-foreground hover:text-warning">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {stockConfigs.length === 0 && (
              <tr><td colSpan={7} className="p-4 text-center text-xs text-muted-foreground">No stocks yet — add one below.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <form onSubmit={submitNew} className="mt-3 flex flex-wrap items-center gap-2">
        <input value={draft.ticker} onChange={(e) => setDraft({ ...draft, ticker: e.target.value })} placeholder="Ticker" className="w-24 rounded-xl border border-border/60 bg-background px-3 py-2 text-sm uppercase outline-none" />
        <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Company name" className="w-44 rounded-xl border border-border/60 bg-background px-3 py-2 text-sm outline-none" />
        <input value={draft.price} onChange={(e) => setDraft({ ...draft, price: formatVNDInput(e.target.value) })} inputMode="numeric" placeholder="Price (VND)" className="w-32 rounded-xl border border-border/60 bg-background px-3 py-2 text-sm tabular-nums outline-none" />
        <input value={draft.growth} onChange={(e) => setDraft({ ...draft, growth: e.target.value })} inputMode="decimal" placeholder="Growth % (e.g. 18.2)" className="w-32 rounded-xl border border-border/60 bg-background px-3 py-2 text-sm tabular-nums outline-none" />
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-navy-gradient px-3 py-2 text-sm font-semibold text-primary-foreground shadow-soft hover:opacity-90">
          <Plus className="h-4 w-4" /> Add stock
        </button>
      </form>

      {flash && (
        <div className={`mt-3 rounded-xl border p-2.5 text-xs ${flash.ok ? "border-success/30 bg-success/10 text-success" : "border-warning/30 bg-warning/10 text-warning"}`}>{flash.msg}</div>
      )}

      {/* Trade records */}
      <div className="mt-5 rounded-xl border border-border/60 bg-background/60 p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Stock trade records</p>
        {investmentLog.filter((e) => e.kind === "stock-buy" || e.kind === "stock-sell").length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">No trades yet.</p>
        ) : (
          <ul className="mt-2 max-h-56 divide-y divide-border/60 overflow-y-auto">
            {investmentLog.filter((e) => e.kind === "stock-buy" || e.kind === "stock-sell").slice(0, 30).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium">{e.kind === "stock-buy" ? "Buy" : "Sell"} {e.asset}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {e.detail} · {monthLabel(e.monthKey)}
                  </p>
                </div>
                <p className={`font-semibold tabular-nums ${e.kind === "stock-buy" ? "text-warning" : "text-success"}`}>
                  {e.kind === "stock-buy" ? "−" : "+"}{fmtVND(e.amount)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={!!buyOpen} onOpenChange={(o) => !o && setBuyOpen(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Buy {buyOpen?.ticker}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="rounded-xl bg-accent p-3">
              <p className="text-xs text-muted-foreground">{buyOpen?.name}</p>
              <p className="mt-1 font-bold tabular-nums">{fmtVND(buyOpen?.price ?? 0)} / share</p>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Quantity</label>
              <input
                value={qty}
                onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))}
                inputMode="numeric"
                className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm tabular-nums outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {[10, 25, 50, 100].map((q) => (
                  <button key={q} type="button" onClick={() => setQty(String(q))} className="rounded-full bg-accent px-2 py-0.5 text-[10px] text-muted-foreground hover:text-foreground">{q}</button>
                ))}
                {buyOpen && (
                  <button type="button" onClick={() => setQty(String(Math.floor(cash / buyOpen.price)))} className="rounded-full bg-mint/30 px-2 py-0.5 text-[10px] font-semibold text-navy-deep hover:bg-mint/50">Max</button>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-accent px-3 py-2 text-xs">
              <span className="text-muted-foreground">Cost</span>
              <span className="font-bold tabular-nums">{fmtVND((parseInt(qty || "0", 10) || 0) * (buyOpen?.price ?? 0))}</span>
            </div>
            <p className="text-[10px] text-muted-foreground">Cash available: <span className="font-semibold tabular-nums text-foreground">{fmtVND(cash)}</span></p>
          </div>
          <DialogFooter>
            <button onClick={() => setBuyOpen(null)} className="rounded-xl border border-border/60 px-3 py-2 text-sm">Cancel</button>
            <button onClick={buy} className="rounded-xl bg-success px-3 py-2 text-sm font-semibold text-white hover:opacity-90">Buy</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
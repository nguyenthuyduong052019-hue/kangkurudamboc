import { useState } from "react";
import { TrendingUp, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { useFinance, finance, fmtVND, STOCKS } from "@/lib/finance-store";
import { useUI, t as tr } from "@/lib/ui-store";

const TICKERS = Object.keys(STOCKS);

export function StockTrade() {
  const { lang } = useUI();
  const { cash, holdings } = useFinance();
  const [ticker, setTicker] = useState<string>("FPT");
  const [shares, setShares] = useState("10");
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [flash, setFlash] = useState<{ ok: boolean; msg: string } | null>(null);

  const meta = STOCKS[ticker];
  const n = Math.max(0, Math.floor(parseInt(shares || "0", 10) || 0));
  const cost = n * meta.last;
  const held = holdings.find((h) => h.ticker === ticker)?.shares ?? 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!n) return;
    const res = side === "buy"
      ? finance.buyStock(ticker, n, meta.last)
      : finance.sellStock(ticker, n, meta.last);
    if (res?.ok) {
      setFlash({ ok: true, msg: `✅ ${side === "buy" ? "Bought" : "Sold"} ${n} ${ticker} @ ${fmtVND(meta.last)} = ${fmtVND(cost)}` });
      setShares("");
    } else {
      setFlash({ ok: false, msg: `⚠️ ${res?.error ?? "Order failed"}` });
    }
    setTimeout(() => setFlash(null), 3000);
  };

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
          <TrendingUp className="h-4 w-4 text-navy-deep" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">{tr("tradeStocks", lang)}</p>
          <p className="text-sm font-semibold">{tr("buySellShares", lang)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{tr("cash", lang)}</p>
          <p className="text-sm font-bold tabular-nums">{fmtVND(cash)}</p>
        </div>
      </div>

      <div className="mt-3 flex gap-1 rounded-xl bg-accent p-1">
        <button onClick={() => setSide("buy")} className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${side === "buy" ? "bg-success/15 text-success shadow-soft" : "text-muted-foreground"}`}>
          {tr("buy", lang)}
        </button>
        <button onClick={() => setSide("sell")} className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${side === "sell" ? "bg-warning/15 text-warning shadow-soft" : "text-muted-foreground"}`}>
          {tr("sell", lang)}
        </button>
      </div>

      <form onSubmit={submit} className="mt-3 space-y-3">
        <div>
          <label className="text-xs text-muted-foreground">{lang === "vi" ? "Mã" : "Ticker"}</label>
          <div className="mt-1 grid grid-cols-4 gap-1.5">
            {TICKERS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTicker(t)}
                className={`rounded-lg px-2 py-1.5 text-xs font-bold transition-colors ${ticker === t ? "bg-foreground text-background" : "bg-accent text-muted-foreground hover:text-foreground"}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-background/60 p-3">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-sm font-semibold">{meta.name}</p>
              <p className="text-[11px] text-muted-foreground">{meta.sector} · last price</p>
            </div>
            <p className="text-base font-bold tabular-nums">{fmtVND(meta.last)}</p>
          </div>
        </div>

        <div>
          <label className="text-xs text-muted-foreground">
            {tr("shares", lang)} {side === "sell" && <span className="text-foreground/70">· {lang === "vi" ? "đang giữ" : "you hold"} {held}</span>}
          </label>
          <input
            value={shares}
            onChange={(e) => setShares(e.target.value.replace(/\D/g, ""))}
            inputMode="numeric"
            placeholder="e.g. 10"
            className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2.5 text-sm tabular-nums outline-none focus:border-foreground/30"
          />
          <div className="mt-1.5 flex flex-wrap gap-1">
            {[10, 25, 50, 100].map((q) => (
              <button key={q} type="button" onClick={() => setShares(String(q))} className="rounded-full bg-accent px-2 py-0.5 text-[10px] text-muted-foreground hover:text-foreground">
                {q}
              </button>
            ))}
            {side === "buy" && (
              <button type="button" onClick={() => setShares(String(Math.floor(cash / meta.last)))} className="rounded-full bg-mint/30 px-2 py-0.5 text-[10px] font-semibold text-navy-deep hover:bg-mint/50">
                Max
              </button>
            )}
            {side === "sell" && held > 0 && (
              <button type="button" onClick={() => setShares(String(held))} className="rounded-full bg-mint/30 px-2 py-0.5 text-[10px] font-semibold text-navy-deep hover:bg-mint/50">
                All ({held})
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-accent px-3 py-2 text-xs">
          <span className="text-muted-foreground">{lang === "vi" ? (side === "buy" ? "Chi phí ước tính" : "Tiền nhận ước tính") : `Estimated ${side === "buy" ? "cost" : "proceeds"}`}</span>
          <span className="font-bold tabular-nums">{fmtVND(cost)}</span>
        </div>

        <button
          type="submit"
          disabled={!n || (side === "buy" ? cost > cash : n > held)}
          className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold shadow-soft transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            side === "buy" ? "bg-success text-white hover:opacity-90" : "bg-warning text-white hover:opacity-90"
          }`}
        >
          {side === "buy" ? <ArrowDownRight className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
          {side === "buy" ? tr("buy", lang) : tr("sell", lang)} {n || 0} {ticker}
        </button>
      </form>

      {flash && (
        <div className={`mt-3 animate-fade-up rounded-xl border p-2.5 text-xs ${flash.ok ? "border-success/30 bg-success/10" : "border-warning/30 bg-warning/10"}`}>
          {flash.msg}
        </div>
      )}
    </div>
  );
}

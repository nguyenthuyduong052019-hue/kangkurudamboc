import { Coins } from "lucide-react";
import { useFinance, finance, fmtVND, formatVNDInput, parseVNDInput, type AssetKey } from "@/lib/finance-store";

const ASSETS: { key: AssetKey; label: string; emoji: string }[] = [
  { key: "cash",    label: "Cash",    emoji: "💵" },
  { key: "savings", label: "Savings", emoji: "🐖" },
  { key: "gold",    label: "Gold",    emoji: "🥇" },
  { key: "usd",     label: "USD",     emoji: "💲" },
];

function compound(principal: number, annualRate: number, years: number) {
  return principal * Math.pow(1 + annualRate, years);
}

export function AssetSimulator() {
  const { assetBalances, assetGrowth } = useFinance();

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
          <Coins className="h-4 w-4 text-navy-deep" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">Portfolio simulation — Cash, Savings, Gold, USD</p>
          <p className="text-sm font-semibold">Projected value at 10Y · 20Y · 30Y</p>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Each row simulates a lump-sum compound growth on your current balance. Rates accept decimals (e.g. 4.5, 18.2).
      </p>

      <div className="mt-4 space-y-4">
        {ASSETS.map((a) => {
          const cap = assetBalances[a.key];
          const rate = assetGrowth[a.key];
          return (
            <div key={a.key} className="rounded-xl border border-border/60 bg-background/60 p-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-lg">{a.emoji}</span>
                <span className="text-sm font-semibold">{a.label}</span>
                <div className="ml-auto flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    Capital
                    <input
                      value={formatVNDInput(cap)}
                      onChange={(e) => finance.setAssetBalance(a.key, parseVNDInput(e.target.value))}
                      inputMode="numeric"
                      className="w-28 rounded-md bg-accent px-2 py-1 text-right text-xs tabular-nums outline-none"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    Annual %
                    <input
                      type="number" step="0.1"
                      value={+(rate * 100).toFixed(2)}
                      onChange={(e) => finance.setAssetGrowth(a.key, (parseFloat(e.target.value) || 0) / 100)}
                      className="w-20 rounded-md bg-accent px-2 py-1 text-right text-xs tabular-nums outline-none"
                    />
                  </label>
                </div>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {[10, 20, 30].map((years) => {
                  const value = compound(cap, rate, years);
                  const roi = cap > 0 ? ((value - cap) / cap) * 100 : 0;
                  return (
                    <div key={years} className="rounded-lg bg-accent/60 p-2.5">
                      <p className="text-[10px] uppercase text-muted-foreground">Year {years}</p>
                      <p className="mt-1 text-sm font-bold tabular-nums truncate" title={fmtVND(value)}>{fmtVND(value)}</p>
                      <div className="mt-1 space-y-0.5 text-[10px] text-muted-foreground">
                        <p>Capital: <span className="tabular-nums text-foreground">{fmtVND(cap)}</span></p>
                        <p>ROI: <span className={`tabular-nums font-semibold ${roi >= 0 ? "text-success" : "text-destructive"}`}>{roi.toFixed(1)}%</span></p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
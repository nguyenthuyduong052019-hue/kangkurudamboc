import { useEffect, useRef, useState } from "react";
import { STOCKS, finance, getFinanceState } from "@/lib/finance-store";

export type LiveMarket = {
  source: string | null;
  stocks: Record<string, number>;
  usdVnd: number | null;
  goldVndPerLuong: number | null;
  goldUsdPerOz: number | null;
  sjcBuyPerLuong: number | null;
  sjcSellPerLuong: number | null;
  goldUpdatedAt: string | null;
  updatedAt: string | null;
  loading: boolean;
  error: string | null;
};

const initial: LiveMarket = {
  source: null,
  stocks: {},
  usdVnd: null,
  goldVndPerLuong: null,
  goldUsdPerOz: null,
  sjcBuyPerLuong: null,
  sjcSellPerLuong: null,
  goldUpdatedAt: null,
  updatedAt: null,
  loading: true,
  error: null,
};

let cache: LiveMarket = initial;
const listeners = new Set<(m: LiveMarket) => void>();
let inflight: Promise<void> | null = null;

function emit(next: LiveMarket) {
  cache = next;
  for (const fn of listeners) fn(next);
}

async function refresh(tickers?: string[]): Promise<void> {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const qs = tickers && tickers.length ? `?tickers=${tickers.join(",")}` : "";
      const r = await fetch(`/api/public/market${qs}`, { cache: "no-store" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = (await r.json()) as Omit<LiveMarket, "loading" | "error">;

      // Patch the global STOCKS map for components reading from it directly.
      for (const [t, p] of Object.entries(j.stocks ?? {})) {
        if (STOCKS[t] && typeof p === "number" && p > 0) STOCKS[t].last = p;
      }

      // Patch user-defined stockConfigs in the finance store so dashboard
      // "Stock Investment" rows reflect live SSI prices.
      const { stockConfigs } = getFinanceState();
      for (const cfg of stockConfigs) {
        const live = j.stocks?.[cfg.ticker];
        if (typeof live === "number" && live > 0 && live !== cfg.price) {
          finance.updateStockConfig(cfg.id, { price: live });
        }
      }

      emit({ ...j, loading: false, error: null });
    } catch (e) {
      emit({
        ...cache,
        loading: false,
        error: e instanceof Error ? e.message : "Failed to load market",
      });
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

let timer: ReturnType<typeof setInterval> | null = null;

export function useLiveMarket(extraTickers?: string[]): LiveMarket {
  const [state, setState] = useState<LiveMarket>(cache);
  const tickersRef = useRef<string[] | undefined>(extraTickers);
  tickersRef.current = extraTickers;

  useEffect(() => {
    listeners.add(setState);
    if (!cache.updatedAt) refresh(tickersRef.current);
    if (!timer) timer = setInterval(() => refresh(tickersRef.current), 60_000);
    return () => {
      listeners.delete(setState);
      if (listeners.size === 0 && timer) {
        clearInterval(timer);
        timer = null;
      }
    };
  }, []);

  return state;
}

/** Manually trigger an immediate refresh (e.g. user clicked Refresh). */
export function refreshLiveMarket(extraTickers?: string[]) {
  return refresh(extraTickers);
}

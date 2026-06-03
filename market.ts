import { createFileRoute } from "@tanstack/react-router";

const DEFAULT_TICKERS = ["FPT", "VCB", "HPG", "VNM", "MWG", "VIC", "ACB", "MSN"];

/**
 * Fetch matched price from SSI iBoard public query API.
 * Returns price in actual VND (SSI returns thousands → multiply by 1000).
 */
async function fetchFromSSI(ticker: string): Promise<number | null> {
  try {
    const url = `https://iboard-query.ssi.com.vn/stock/symbol/${encodeURIComponent(ticker)}`;
    const r = await fetch(url, {
      headers: { accept: "application/json", "user-agent": "Mozilla/5.0" },
    });
    if (!r.ok) return null;
    const j = (await r.json()) as {
      data?: { matchedPrice?: number; refPrice?: number; lastPrice?: number };
    };
    const raw =
      j.data?.matchedPrice ?? j.data?.lastPrice ?? j.data?.refPrice ?? null;
    if (typeof raw !== "number" || raw <= 0) return null;
    // SSI quotes in thousands of VND (e.g. 145.5 = 145,500 VND)
    return Math.round(raw < 1000 ? raw * 1000 : raw);
  } catch {
    return null;
  }
}

async function fetchFromTCBS(ticker: string): Promise<number | null> {
  try {
    const to = Math.floor(Date.now() / 1000);
    const url = `https://apipubaws.tcbs.com.vn/stock-insight/v1/stock/bars-long-term?ticker=${ticker}&type=stock&resolution=D&to=${to}&countBack=1`;
    const r = await fetch(url, { headers: { accept: "application/json" } });
    if (!r.ok) return null;
    const j = (await r.json()) as { data?: Array<{ close?: number }> };
    const close = j.data?.[0]?.close;
    if (typeof close !== "number") return null;
    return Math.round(close * 1000);
  } catch {
    return null;
  }
}

async function fetchTicker(ticker: string): Promise<number | null> {
  // Primary: SSI. Fallback: TCBS.
  return (await fetchFromSSI(ticker)) ?? (await fetchFromTCBS(ticker));
}

async function fetchUsdVnd(): Promise<number | null> {
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!r.ok) return null;
    const j = (await r.json()) as { rates?: { VND?: number } };
    return j.rates?.VND ?? null;
  } catch {
    return null;
  }
}

async function fetchGoldUsdPerOz(): Promise<number | null> {
  try {
    const r = await fetch("https://api.gold-api.com/price/XAU");
    if (!r.ok) return null;
    const j = (await r.json()) as { price?: number };
    return typeof j.price === "number" ? j.price : null;
  } catch {
    return null;
  }
}

/**
 * Fetch SJC gold bar (vàng miếng SJC) price from CafeF.
 * Returns prices in VND per lượng (37.5g) and the source timestamp.
 */
async function fetchSjcGold(): Promise<{
  buy: number | null;
  sell: number | null;
  worldVnd: number | null;
  worldUsd: number | null;
  updatedAt: string | null;
} | null> {
  try {
    const r = await fetch(
      "https://cafef.vn/du-lieu/Ajax/ajaxgoldpricehistory.ashx?index=2",
      { headers: { accept: "application/json", "user-agent": "Mozilla/5.0" } },
    );
    if (!r.ok) return null;
    const j = (await r.json()) as {
      Data?: {
        goldPriceWorlds?: {
          price?: number;
          goldPriceWorldVND?: number;
          lastUpdate?: string;
        };
        goldPriceWorldHistories?: Array<{
          name?: string;
          buyPrice?: number;
          sellPrice?: number;
          createdAt?: string;
        }>;
      };
    };
    const sjc = j.Data?.goldPriceWorldHistories?.find((x) => x.name === "SJC");
    const toVnd = (n?: number) =>
      typeof n === "number" && n > 0 ? Math.round(n * 1_000_000) : null;
    return {
      buy: toVnd(sjc?.buyPrice),
      sell: toVnd(sjc?.sellPrice),
      worldVnd: j.Data?.goldPriceWorlds?.goldPriceWorldVND ?? null,
      worldUsd: j.Data?.goldPriceWorlds?.price ?? null,
      updatedAt: sjc?.createdAt ?? j.Data?.goldPriceWorlds?.lastUpdate ?? null,
    };
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/api/public/market")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const tickersParam = url.searchParams.get("tickers");
        const tickers = tickersParam
          ? tickersParam
              .split(",")
              .map((t) => t.trim().toUpperCase())
              .filter(Boolean)
              .slice(0, 30)
          : DEFAULT_TICKERS;

        const [stockResults, usdVnd, goldUsd, sjc] = await Promise.all([
          Promise.all(tickers.map(async (t) => [t, await fetchTicker(t)] as const)),
          fetchUsdVnd(),
          fetchGoldUsdPerOz(),
          fetchSjcGold(),
        ]);

        const stocks: Record<string, number> = {};
        for (const [t, p] of stockResults) if (p != null) stocks[t] = p;

        // Prefer real SJC sell price (vàng miếng). Fallback to XAU→VND conversion.
        const goldVndPerLuong =
          sjc?.sell ??
          sjc?.worldVnd ??
          (goldUsd != null && usdVnd != null
            ? Math.round((goldUsd / 31.1035) * 37.5 * usdVnd)
            : null);

        return new Response(
          JSON.stringify({
            source: "SSI iBoard (fallback TCBS)",
            stocks,
            usdVnd,
            goldVndPerLuong,
            goldUsdPerOz: goldUsd ?? sjc?.worldUsd ?? null,
            sjcBuyPerLuong: sjc?.buy ?? null,
            sjcSellPerLuong: sjc?.sell ?? null,
            goldUpdatedAt: sjc?.updatedAt ?? null,
            updatedAt: new Date().toISOString(),
          }),
          {
            status: 200,
            headers: {
              "content-type": "application/json",
              "cache-control": "public, max-age=60",
            },
          },
        );
      },
    },
  },
});

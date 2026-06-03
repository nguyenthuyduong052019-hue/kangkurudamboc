import { finance } from "./finance-store";

const SEED_KEY = "finly:seed:2026-jan-may:v3";

const DEFAULT_STOCKS = [
  { ticker: "FPT", name: "FPT Corporation",   price: 145_500, growth: 0.182 },
  { ticker: "VCB", name: "Vietcombank",        price:  93_800, growth: 0.115 },
  { ticker: "HPG", name: "Hoa Phat Group",     price:  28_450, growth: 0.140 },
  { ticker: "VNM", name: "Vinamilk",           price:  76_900, growth: 0.072 },
  { ticker: "MWG", name: "Mobile World",       price:  61_700, growth: 0.165 },
  { ticker: "VIC", name: "Vingroup",           price:  41_200, growth: 0.095 },
];

// Monthly allocation plan (VND) per non-stock asset class.
const ALLOC_PLAN: Record<number, Partial<Record<"savings" | "gold" | "usd" | "other", number>>> = {
  1: { savings: 30_000_000, gold: 20_000_000, usd: 15_000_000 },
  2: { savings: 25_000_000, gold: 10_000_000, other: 5_000_000 },
  3: { savings: 35_000_000, usd: 20_000_000 },
  4: { savings: 20_000_000, gold: 15_000_000, usd: 10_000_000, other: 5_000_000 },
  5: { savings: 40_000_000, gold: 10_000_000 },
};

// Monthly stock purchase plan: [ticker, shares]
const STOCK_PLAN: Record<number, [string, number][]> = {
  1: [["FPT", 80], ["VCB", 120]],
  2: [["HPG", 400], ["VNM", 100]],
  3: [["FPT", 50], ["MWG", 150]],
  4: [["VCB", 80], ["VIC", 200], ["HPG", 200]],
  5: [["FPT", 60], ["VNM", 120], ["MWG", 100]],
};

const INCOME_CATS = [
  { merchant: "Sales revenue", weight: 5, min: 8_000_000, max: 45_000_000 },
  { merchant: "Service revenue", weight: 4, min: 5_000_000, max: 30_000_000 },
  { merchant: "Consulting fee", weight: 2, min: 10_000_000, max: 25_000_000 },
  { merchant: "Subscription", weight: 3, min: 2_000_000, max: 8_000_000 },
  { merchant: "Other", weight: 1, min: 1_000_000, max: 5_000_000 },
] as const;

const EXPENSE_CATS = [
  { merchant: "Payroll",   category: "Payroll" as const,   weight: 3, min: 15_000_000, max: 50_000_000 },
  { merchant: "Rent",      category: "Rent" as const,      weight: 2, min: 8_000_000,  max: 20_000_000 },
  { merchant: "Utilities", category: "Utilities" as const, weight: 3, min: 1_000_000,  max: 4_000_000 },
  { merchant: "Supplies",  category: "Supplies" as const,  weight: 4, min: 500_000,    max: 5_000_000 },
  { merchant: "Marketing", category: "Marketing" as const, weight: 3, min: 2_000_000,  max: 15_000_000 },
  { merchant: "Software",  category: "Software" as const,  weight: 3, min: 500_000,    max: 6_000_000 },
  { merchant: "Travel",    category: "Travel" as const,    weight: 2, min: 1_000_000,  max: 8_000_000 },
  { merchant: "Taxes",     category: "Taxes" as const,     weight: 1, min: 5_000_000,  max: 20_000_000 },
  { merchant: "Bills",     category: "Bills" as const,     weight: 2, min: 500_000,    max: 3_000_000 },
  { merchant: "Other",     category: "Other" as const,     weight: 1, min: 300_000,    max: 2_000_000 },
];

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T extends { weight: number }>(arr: readonly T[], rand: () => number): T {
  const total = arr.reduce((s, x) => s + x.weight, 0);
  let r = rand() * total;
  for (const x of arr) {
    r -= x.weight;
    if (r <= 0) return x;
  }
  return arr[arr.length - 1];
}

function roundTo(n: number, step = 50_000) {
  return Math.round(n / step) * step;
}

export function maybeSeedBusiness2026() {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(SEED_KEY)) return;

  const rand = mulberry32(20260115);

  // Seed default Vietnamese stock universe (no purchases yet)
  for (const s of DEFAULT_STOCKS) {
    finance.addStockConfig(s);
  }

  for (let month = 1; month <= 5; month++) {
    const daysInMonth = new Date(2026, month, 0).getDate();
    const count = 30 + Math.floor(rand() * 11); // 30-40
    // ~40% income, ~60% expense
    const incomeCount = Math.round(count * 0.4);
    const expenseCount = count - incomeCount;

    for (let i = 0; i < incomeCount; i++) {
      const cat = pickWeighted(INCOME_CATS, rand);
      const day = 1 + Math.floor(rand() * daysInMonth);
      const amount = roundTo(cat.min + rand() * (cat.max - cat.min));
      const ts = new Date(2026, month - 1, day, 10 + Math.floor(rand() * 8), Math.floor(rand() * 60)).getTime();
      finance.addTransactionAt(
        { merchant: cat.merchant, category: "Income", amount, note: undefined },
        ts,
      );
    }

    for (let i = 0; i < expenseCount; i++) {
      const cat = pickWeighted(EXPENSE_CATS, rand);
      const day = 1 + Math.floor(rand() * daysInMonth);
      const amount = roundTo(cat.min + rand() * (cat.max - cat.min));
      const ts = new Date(2026, month - 1, day, 9 + Math.floor(rand() * 9), Math.floor(rand() * 60)).getTime();
      finance.addTransactionAt(
        { merchant: cat.merchant, category: cat.category, amount: -amount, note: undefined },
        ts,
      );
    }

    const key = `2026-${String(month).padStart(2, "0")}`;

    // Allocations to non-stock assets
    const plan = ALLOC_PLAN[month] || {};
    for (const [asset, amt] of Object.entries(plan)) {
      if (amt && amt > 0) {
        finance.allocateCashToAsset(asset as "savings" | "gold" | "usd" | "other", amt, key);
      }
    }

    // Stock buys this month
    const buys = STOCK_PLAN[month] || [];
    for (const [ticker, shares] of buys) {
      const cfg = DEFAULT_STOCKS.find((s) => s.ticker === ticker);
      if (!cfg) continue;
      finance.buyStockWithCash(ticker, shares, cfg.price, key);
    }
  }

  localStorage.setItem(SEED_KEY, "1");
}
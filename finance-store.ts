import { useSyncExternalStore } from "react";

export type Category =
  | "Payroll" | "Rent" | "Utilities" | "Supplies" | "Marketing"
  | "Software" | "Taxes" | "Travel" | "Bills" | "Other"
  | "Investment" | "Income" | "Savings";

export type Tx = {
  id: string;
  ts: number;        // timestamp ms
  merchant: string;
  category: Category;
  amount: number;    // negative = expense, positive = income
  note?: string;
};

export type Holding = {
  ticker: string;
  shares: number;
  avg: number;       // average cost per share (VND)
};

export type Goal = {
  id: string;
  name: string;
  emoji: string;
  target: number;
  current: number;
  deadline: string;
};

export type IncomeSource = {
  id: string;
  name: string;
  amount: number;       // monthly amount in VND
  active: boolean;
};

export type AllocationKey = "stocks" | "savings" | "cash" | "gold" | "usd" | "other";
export type Allocation = Record<AllocationKey, number>; // percentages summing to 100
export type AssetKey = "cash" | "savings" | "gold" | "usd" | "other";
export type AssetBalances = Record<AssetKey, number>;
export type AssetGrowth = Record<AssetKey, number>; // annual rate decimals (0.045 = 4.5%)
export type StocksGrowth = number; // weighted avg derived; kept for API symmetry

export type MonthData = {
  income: number;
  expense: number;
  contributions: Record<AllocationKey, number>; // capital allocated this month per asset
};

export type StockConfig = {
  id: string;
  ticker: string;
  name: string;
  price: number;        // current price in VND
  growth: number;       // expected annual growth, decimal (0.12 = 12%)
  active: boolean;
};

export type FinanceState = {
  cash: number;             // available cash in VND (also reflects bank balance)
  transactions: Tx[];
  holdings: Holding[];
  goals: Goal[];
  incomeSources: IncomeSource[];
  allocation: Allocation;
  stockConfigs: StockConfig[];
  assetBalances: AssetBalances;     // simulated actual amounts held per asset class
  assetGrowth: AssetGrowth;          // annual growth rate per asset class (decimals)
  actualHoldings: Record<string, number>; // simulated current actual share counts per ticker
  months: Record<string, MonthData>; // keyed YYYY-MM, user-entered monthly history
  investmentLog: InvestmentEvent[];   // chronological log of allocations & stock trades
  departments: Department[];
  departmentBudgets: DepartmentBudgets;
  // Unit-priced holdings (gold in taels, usd in dollars) and the VND invested.
  assetUnits: { gold: number; usd: number };
  assetInvested: { gold: number; usd: number };
  // User-editable price overrides; when set they trump live SSI/SJC values.
  priceOverrides: { goldBuy: number | null; goldSell: number | null; usdVnd: number | null };
  // Append-only log of price changes (gold / usd).
  priceLog: PriceUpdateEvent[];
};

export type InvestmentEvent = {
  id: string;
  ts: number;
  kind: "allocation" | "stock-buy" | "stock-sell" | "asset-sell";
  asset: string;         // asset label or ticker
  amount: number;        // VND, positive
  detail?: string;       // e.g. "12 shares @ 145,500"
  monthKey: string;
  /** Snapshot of total units held immediately AFTER this transaction
   *  (taels for gold, dollars for usd). Frozen forever — does not
   *  retroactively change when later trades happen. */
  unitsHeldAtTx?: number;
  /** Realized P&L (VND) for asset-sell events. */
  realizedPnL?: number;
  /** Average cost per unit at the moment of sell (VND). */
  avgCostAtTx?: number;
};

export type PriceUpdateEvent = {
  id: string;
  ts: number;
  asset: "gold" | "usd";
  // For gold both buy/sell change; for usd only sell side is meaningful.
  buyBefore?: number | null;
  buyAfter?: number | null;
  sellBefore?: number | null;
  sellAfter?: number | null;
  unitsHeld: number;
  valueBefore: number;
  valueAfter: number;
  source?: "manual" | "live-sync";
};

export type Department = {
  id: string;
  name: string;
  color: string;
  icon?: string;
};

export type DeptBudget = { income: number; expense: number };
/** Keyed by `${monthKey}:${departmentId}`. */
export type DepartmentBudgets = Record<string, DeptBudget>;

// --- Vietnamese stock universe (last price in VND) ---
export const STOCKS: Record<string, { name: string; sector: string; last: number; color: string }> = {
  FPT: { name: "FPT Corp",        sector: "Tech",     last: 145_500, color: "oklch(0.55 0.12 175)" },
  VCB: { name: "Vietcombank",      sector: "Banking",  last:  93_800, color: "oklch(0.32 0.05 255)" },
  HPG: { name: "Hoa Phat Group",   sector: "Steel",    last:  28_450, color: "oklch(0.78 0.15 75)" },
  VNM: { name: "Vinamilk",         sector: "Consumer", last:  76_900, color: "oklch(0.86 0.13 165)" },
  MWG: { name: "Mobile World",     sector: "Retail",   last:  61_700, color: "oklch(0.62 0.18 25)" },
  VIC: { name: "Vingroup",         sector: "Real est.",last:  41_200, color: "oklch(0.6 0.18 295)" },
  ACB: { name: "Asia Comm. Bank",  sector: "Banking",  last:  24_300, color: "oklch(0.5 0.12 220)" },
  MSN: { name: "Masan Group",      sector: "Consumer", last:  72_100, color: "oklch(0.7 0.13 50)" },
};

const STORAGE_KEY = "finly:state:v4";

const initial: FinanceState = {
  cash: 0,
  transactions: [],
  holdings: [],
  goals: [
  ],
  incomeSources: [],
  allocation: { stocks: 50, savings: 10, cash: 10, gold: 10, usd: 10, other: 10 },
  stockConfigs: [],
  assetBalances: { cash: 0, savings: 0, gold: 0, usd: 0, other: 0 },
  assetGrowth:   { cash: 0,          savings: 0.055,     gold: 0.082,     usd: 0.04,       other: 0.03 },
  actualHoldings: {},
  months: {},
  investmentLog: [],
  departments: [
    { id: "dept-sales",       name: "Sales",           color: "oklch(0.65 0.18 25)",  icon: "💼" },
    { id: "dept-marketing",   name: "Marketing",       color: "oklch(0.7 0.16 295)",  icon: "📣" },
    { id: "dept-engineering", name: "Engineering",     color: "oklch(0.55 0.12 175)", icon: "⚙️" },
    { id: "dept-operations",  name: "Operations",      color: "oklch(0.78 0.15 75)",  icon: "🏭" },
    { id: "dept-hr",          name: "Human Resources", color: "oklch(0.86 0.13 165)", icon: "👥" },
    { id: "dept-finance",     name: "Finance",         color: "oklch(0.5 0.12 220)",  icon: "📊" },
  ],
  departmentBudgets: {},
  assetUnits: { gold: 0, usd: 0 },
  assetInvested: { gold: 0, usd: 0 },
  priceOverrides: { goldBuy: null, goldSell: null, usdVnd: null },
  priceLog: [],
};

function load(): FinanceState {
  if (typeof window === "undefined") return initial;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw);
    return { ...initial, ...parsed };
  } catch {
    return initial;
  }
}

let state: FinanceState = load();
const listeners = new Set<() => void>();

function persist() {
  if (typeof window !== "undefined") {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }
}
function emit() { listeners.forEach((l) => l()); }
function set(updater: (s: FinanceState) => FinanceState) {
  state = updater(state);
  persist(); emit();
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const getSnapshot = () => state;

export function useFinance() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Read the current finance state outside of React (e.g. in plain hooks). */
export const getFinanceState = (): FinanceState => state;

// --- Actions ---
export const finance = {
  addTransaction(input: { merchant: string; category: Category; amount: number; note?: string }) {
    const tx: Tx = { id: crypto.randomUUID(), ts: Date.now(), ...input };
    set((s) => ({ ...s, cash: s.cash + tx.amount, transactions: [tx, ...s.transactions] }));
    return tx;
  },
  /** Add a transaction backdated to a chosen timestamp (cash still adjusts now). */
  addTransactionAt(input: { merchant: string; category: Category; amount: number; note?: string }, ts: number) {
    const tx: Tx = { id: crypto.randomUUID(), ts, ...input };
    set((s) => {
      const key = monthKeyOf(ts);
      const cur = ensureMonth(s, key);
      const months = { ...s.months };
      if (tx.amount > 0 && tx.category === "Income") {
        months[key] = { ...cur, income: cur.income + tx.amount };
      } else if (tx.amount < 0 && tx.category !== "Investment") {
        months[key] = { ...cur, expense: cur.expense + Math.abs(tx.amount) };
      }
      return { ...s, cash: s.cash + tx.amount, transactions: [tx, ...s.transactions], months };
    });
    return tx;
  },
  removeTransaction(id: string) {
    set((s) => {
      const tx = s.transactions.find((t) => t.id === id);
      if (!tx) return s;
      const key = monthKeyOf(tx.ts);
      const cur = ensureMonth(s, key);
      const months = { ...s.months };
      if (tx.amount > 0 && tx.category === "Income") {
        months[key] = { ...cur, income: Math.max(0, cur.income - tx.amount) };
      } else if (tx.amount < 0 && tx.category !== "Investment") {
        months[key] = { ...cur, expense: Math.max(0, cur.expense - Math.abs(tx.amount)) };
      }
      return { ...s, cash: s.cash - tx.amount, transactions: s.transactions.filter((t) => t.id !== id), months };
    });
  },
  deposit(amount: number, source = "Cash deposit") {
    if (amount <= 0) return;
    return finance.addTransaction({ merchant: source, category: "Income", amount });
  },
  spend(amount: number, merchant: string, category: Category) {
    if (amount <= 0) return;
    return finance.addTransaction({ merchant, category, amount: -Math.abs(amount) });
  },
  buyStock(ticker: string, shares: number, price: number) {
    if (shares <= 0 || price <= 0) return { ok: false, error: "Invalid order" };
    const cost = shares * price;
    if (state.cash < cost) return { ok: false, error: "Not enough cash" };
    set((s) => {
      const existing = s.holdings.find((h) => h.ticker === ticker);
      let holdings: Holding[];
      if (existing) {
        const totalShares = existing.shares + shares;
        const newAvg = (existing.shares * existing.avg + shares * price) / totalShares;
        holdings = s.holdings.map((h) => h.ticker === ticker ? { ...h, shares: totalShares, avg: Math.round(newAvg) } : h);
      } else {
        holdings = [...s.holdings, { ticker, shares, avg: price }];
      }
      const tx: Tx = {
        id: crypto.randomUUID(), ts: Date.now(),
        merchant: `${ticker} — buy ${shares} shares`, category: "Investment", amount: -cost,
      };
      return { ...s, cash: s.cash - cost, holdings, transactions: [tx, ...s.transactions] };
    });
    return { ok: true };
  },
  sellStock(ticker: string, shares: number, price: number) {
    if (shares <= 0 || price <= 0) return { ok: false, error: "Invalid order" };
    const h = state.holdings.find((x) => x.ticker === ticker);
    if (!h || h.shares < shares) return { ok: false, error: "Not enough shares" };
    const proceeds = shares * price;
    set((s) => {
      const holdings = s.holdings
        .map((x) => x.ticker === ticker ? { ...x, shares: x.shares - shares } : x)
        .filter((x) => x.shares > 0);
      const tx: Tx = {
        id: crypto.randomUUID(), ts: Date.now(),
        merchant: `${ticker} — sell ${shares} shares`, category: "Investment", amount: proceeds,
      };
      return { ...s, cash: s.cash + proceeds, holdings, transactions: [tx, ...s.transactions] };
    });
    return { ok: true };
  },
  addGoal(g: Omit<Goal, "id" | "current"> & { current?: number }) {
    set((s) => ({ ...s, goals: [...s.goals, { ...g, id: crypto.randomUUID(), current: g.current ?? 0 }] }));
  },
  contributeGoal(id: string, amount: number) {
    if (amount <= 0 || state.cash < amount) return { ok: false, error: "Not enough cash" };
    set((s) => {
      const tx: Tx = { id: crypto.randomUUID(), ts: Date.now(), merchant: "Goal contribution", category: "Savings", amount: -amount };
      return {
        ...s,
        cash: s.cash - amount,
        goals: s.goals.map((g) => g.id === id ? { ...g, current: g.current + amount } : g),
        transactions: [tx, ...s.transactions],
      };
    });
    return { ok: true };
  },
  reset() {
    set(() => initial);
  },
  // ---- Income sources ----
  addIncomeSource(name: string, amount: number) {
    if (!name.trim() || amount <= 0) return;
    const amt = Math.round(amount);
    const tx: Tx = { id: crypto.randomUUID(), ts: Date.now(), merchant: `${name.trim()} · added`, category: "Income", amount: amt };
    set((s) => ({
      ...s,
      cash: s.cash + amt,
      incomeSources: [...s.incomeSources, { id: crypto.randomUUID(), name: name.trim(), amount: amt, active: true }],
      transactions: [tx, ...s.transactions],
    }));
  },
  updateIncomeSource(id: string, patch: Partial<IncomeSource>) {
    set((s) => ({ ...s, incomeSources: s.incomeSources.map((i) => i.id === id ? { ...i, ...patch } : i) }));
  },
  removeIncomeSource(id: string) {
    set((s) => ({ ...s, incomeSources: s.incomeSources.filter((i) => i.id !== id) }));
  },
  // ---- Allocation ----
  setAllocation(a: Allocation) {
    set((s) => ({ ...s, allocation: a }));
  },
  // ---- Stock configs ----
  addStockConfig(cfg: Omit<StockConfig, "id" | "active"> & { active?: boolean }) {
    set((s) => ({ ...s, stockConfigs: [...s.stockConfigs, { id: crypto.randomUUID(), active: cfg.active ?? true, ...cfg }] }));
  },
  updateStockConfig(id: string, patch: Partial<StockConfig>) {
    set((s) => ({ ...s, stockConfigs: s.stockConfigs.map((c) => c.id === id ? { ...c, ...patch } : c) }));
  },
  removeStockConfig(id: string) {
    set((s) => ({ ...s, stockConfigs: s.stockConfigs.filter((c) => c.id !== id) }));
  },
  setAssetBalance(k: AssetKey, n: number) {
    set((s) => ({ ...s, assetBalances: { ...s.assetBalances, [k]: Math.max(0, Math.round(n)) } }));
  },
  setAssetGrowth(k: AssetKey, n: number) {
    set((s) => ({ ...s, assetGrowth: { ...s.assetGrowth, [k]: Math.max(-1, n) } }));
  },
  setActualHolding(ticker: string, shares: number) {
    set((s) => ({ ...s, actualHoldings: { ...s.actualHoldings, [ticker]: Math.max(0, shares) } }));
  },
  rebalanceActualHoldings(target: Record<string, number>) {
    set((s) => ({ ...s, actualHoldings: { ...s.actualHoldings, ...target } }));
  },
  // ---- Monthly history ----
  setMonthIncome(key: string, n: number) {
    set((s) => {
      const cur = ensureMonth(s, key);
      return { ...s, months: { ...s.months, [key]: { ...cur, income: Math.max(0, Math.round(n)) } } };
    });
  },
  setMonthExpense(key: string, n: number) {
    set((s) => {
      const cur = ensureMonth(s, key);
      return { ...s, months: { ...s.months, [key]: { ...cur, expense: Math.max(0, Math.round(n)) } } };
    });
  },
  // Move money from cash balance into a non-stock asset class and record monthly contribution.
  allocateCashToAsset(assetKey: AssetKey, amount: number, key = currentMonthKey()) {
    const amt = Math.max(0, Math.round(amount));
    if (amt <= 0) return { ok: false, error: "Invalid amount" };
    const availableForMonth = cashAtMonthEnd(state, key);
    if (availableForMonth < amt) return { ok: false, error: "Not enough cash in that month" };
    set((s) => {
      const cur = ensureMonth(s, key);
      const contributions = { ...cur.contributions, [assetKey]: (cur.contributions[assetKey] || 0) + amt };
      const ts = effectiveTsForMonth(key);
      const assetLabel = assetKey.charAt(0).toUpperCase() + assetKey.slice(1);
      const tx: Tx = {
        id: crypto.randomUUID(), ts,
        merchant: `Allocate cash → ${assetLabel}`, category: "Investment", amount: -amt,
      };
      const event: InvestmentEvent = {
        id: crypto.randomUUID(), ts, kind: "allocation",
        asset: assetLabel, amount: amt, monthKey: key,
      };
      return {
        ...s,
        cash: s.cash - amt,
        assetBalances: { ...s.assetBalances, [assetKey]: (s.assetBalances[assetKey] || 0) + amt },
        months: { ...s.months, [key]: { ...cur, contributions } },
        transactions: [tx, ...s.transactions],
        investmentLog: [event, ...s.investmentLog],
      };
    });
    return { ok: true };
  },
  // Buy shares directly with cash balance and record the capital as a stocks contribution.
  buyStockWithCash(ticker: string, shares: number, price: number, key = currentMonthKey()) {
    if (shares <= 0 || price <= 0) return { ok: false, error: "Invalid order" };
    const cost = Math.round(shares * price);
    const availableForMonth = cashAtMonthEnd(state, key);
    if (availableForMonth < cost) return { ok: false, error: "Not enough cash in that month" };
    set((s) => {
      const existing = s.holdings.find((h) => h.ticker === ticker);
      let holdings: Holding[];
      if (existing) {
        const totalShares = existing.shares + shares;
        const newAvg = (existing.shares * existing.avg + shares * price) / totalShares;
        holdings = s.holdings.map((h) => h.ticker === ticker ? { ...h, shares: totalShares, avg: Math.round(newAvg) } : h);
      } else {
        holdings = [...s.holdings, { ticker, shares, avg: price }];
      }
      const actualHoldings = { ...s.actualHoldings, [ticker]: (s.actualHoldings[ticker] || 0) + shares };
      const cur = ensureMonth(s, key);
      const contributions = { ...cur.contributions, stocks: (cur.contributions.stocks || 0) + cost };
      const ts = effectiveTsForMonth(key);
      const tx: Tx = { id: crypto.randomUUID(), ts, merchant: `${ticker} — buy ${shares} shares`, category: "Investment", amount: -cost };
      const event: InvestmentEvent = {
        id: crypto.randomUUID(), ts, kind: "stock-buy",
        asset: ticker, amount: cost,
        detail: `${shares} sh @ ${price.toLocaleString("vi-VN")} ₫`,
        monthKey: key,
      };
      return {
        ...s,
        cash: s.cash - cost,
        holdings, actualHoldings,
        transactions: [tx, ...s.transactions],
        months: { ...s.months, [key]: { ...cur, contributions } },
        investmentLog: [event, ...s.investmentLog],
      };
    });
    return { ok: true };
  },
  // Move money from a non-stock asset class back into cash.
  deallocateAssetToCash(assetKey: AssetKey, amount: number, key = currentMonthKey()) {
    const amt = Math.max(0, Math.round(amount));
    if (amt <= 0) return { ok: false, error: "Invalid amount" };
    if ((state.assetBalances[assetKey] || 0) < amt) return { ok: false, error: `Not enough ${assetKey}` };
    set((s) => {
      const cur = ensureMonth(s, key);
      // Allow contributions to go negative so capital-invested reflects the withdrawal.
      const contributions = { ...cur.contributions, [assetKey]: (cur.contributions[assetKey] || 0) - amt };
      const ts = effectiveTsForMonth(key);
      const assetLabel = assetKey.charAt(0).toUpperCase() + assetKey.slice(1);
      const tx: Tx = {
        id: crypto.randomUUID(), ts,
        merchant: `${assetLabel} → Cash`, category: "Investment", amount: amt,
      };
      const event: InvestmentEvent = {
        id: crypto.randomUUID(), ts, kind: "allocation",
        asset: `${assetLabel} → Cash`, amount: -amt, monthKey: key,
      };
      return {
        ...s,
        cash: s.cash + amt,
        assetBalances: { ...s.assetBalances, [assetKey]: (s.assetBalances[assetKey] || 0) - amt },
        months: { ...s.months, [key]: { ...cur, contributions } },
        transactions: [tx, ...s.transactions],
        investmentLog: [event, ...s.investmentLog],
      };
    });
    return { ok: true };
  },
  // ---- Departments ----
  addDepartment(name: string, color?: string, icon?: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const palette = [
      "oklch(0.65 0.18 25)", "oklch(0.7 0.16 295)", "oklch(0.55 0.12 175)",
      "oklch(0.78 0.15 75)", "oklch(0.86 0.13 165)", "oklch(0.5 0.12 220)",
      "oklch(0.6 0.18 50)",  "oklch(0.62 0.18 320)",
    ];
    set((s) => ({
      ...s,
      departments: [...s.departments, {
        id: crypto.randomUUID(),
        name: trimmed,
        color: color || palette[s.departments.length % palette.length],
        icon: icon || "🏢",
      }],
    }));
  },
  renameDepartment(id: string, name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    set((s) => ({ ...s, departments: s.departments.map((d) => d.id === id ? { ...d, name: trimmed } : d) }));
  },
  removeDepartment(id: string) {
    set((s) => {
      const budgets = { ...s.departmentBudgets };
      for (const k of Object.keys(budgets)) {
        if (k.endsWith(`:${id}`)) delete budgets[k];
      }
      return { ...s, departments: s.departments.filter((d) => d.id !== id), departmentBudgets: budgets };
    });
  },
  setDepartmentBudget(monthKey: string, deptId: string, patch: Partial<DeptBudget>) {
    set((s) => {
      const k = `${monthKey}:${deptId}`;
      const cur = s.departmentBudgets[k] ?? { income: 0, expense: 0 };
      const next: DeptBudget = {
        income: Math.max(0, Math.round(patch.income ?? cur.income)),
        expense: Math.max(0, Math.round(patch.expense ?? cur.expense)),
      };
      return { ...s, departmentBudgets: { ...s.departmentBudgets, [k]: next } };
    });
  },
  // ---- Gold & USD unit-priced trading ----
  /** Buy gold using cash. `sellPriceVnd` = current SJC sell (VND per tael) used for current value. */
  buyGoldWithCash(vndAmount: number, buyPriceVnd: number, sellPriceVnd: number, key = currentMonthKey()) {
    const amt = Math.max(0, Math.round(vndAmount));
    if (amt <= 0 || buyPriceVnd <= 0 || sellPriceVnd <= 0) return { ok: false, error: "Invalid input" };
    const availableForMonth = cashAtMonthEnd(state, key);
    if (availableForMonth < amt) return { ok: false, error: "Not enough cash in that month" };
    const taels = amt / buyPriceVnd;
    set((s) => {
      const cur = ensureMonth(s, key);
      const newUnits = s.assetUnits.gold + taels;
      const newInvested = s.assetInvested.gold + amt;
      const currentValue = Math.round(newUnits * sellPriceVnd);
      const ts = effectiveTsForMonth(key);
      const tx: Tx = { id: crypto.randomUUID(), ts, merchant: `Gold buy — ${taels.toFixed(4)} tael`, category: "Investment", amount: -amt };
      const event: InvestmentEvent = {
        id: crypto.randomUUID(), ts, kind: "allocation",
        asset: "Gold",
        amount: amt,
        detail: `${taels.toFixed(4)} tael @ ${Math.round(buyPriceVnd).toLocaleString("vi-VN")} ₫/tael`,
        monthKey: key,
        unitsHeldAtTx: newUnits,
      };
      const contributions = { ...cur.contributions, gold: (cur.contributions.gold || 0) + amt };
      return {
        ...s,
        cash: s.cash - amt,
        assetUnits: { ...s.assetUnits, gold: newUnits },
        assetInvested: { ...s.assetInvested, gold: newInvested },
        assetBalances: { ...s.assetBalances, gold: currentValue },
        priceOverrides: { ...s.priceOverrides, goldBuy: Math.round(buyPriceVnd), goldSell: Math.round(sellPriceVnd) },
        months: { ...s.months, [key]: { ...cur, contributions } },
        transactions: [tx, ...s.transactions],
        investmentLog: [event, ...s.investmentLog],
      };
    });
    return { ok: true };
  },
  /** Buy USD using cash at given rate (VND per USD). */
  buyUsdWithCash(vndAmount: number, rateVnd: number, key = currentMonthKey()) {
    const amt = Math.max(0, Math.round(vndAmount));
    if (amt <= 0 || rateVnd <= 0) return { ok: false, error: "Invalid input" };
    const availableForMonth = cashAtMonthEnd(state, key);
    if (availableForMonth < amt) return { ok: false, error: "Not enough cash in that month" };
    const usd = amt / rateVnd;
    set((s) => {
      const cur = ensureMonth(s, key);
      const newUnits = s.assetUnits.usd + usd;
      const newInvested = s.assetInvested.usd + amt;
      const currentValue = Math.round(newUnits * rateVnd);
      const ts = effectiveTsForMonth(key);
      const tx: Tx = { id: crypto.randomUUID(), ts, merchant: `USD buy — $${usd.toFixed(2)}`, category: "Investment", amount: -amt };
      const event: InvestmentEvent = {
        id: crypto.randomUUID(), ts, kind: "allocation",
        asset: "USD",
        amount: amt,
        detail: `$${usd.toFixed(2)} @ ${Math.round(rateVnd).toLocaleString("vi-VN")} ₫/USD`,
        monthKey: key,
        unitsHeldAtTx: newUnits,
      };
      const contributions = { ...cur.contributions, usd: (cur.contributions.usd || 0) + amt };
      return {
        ...s,
        cash: s.cash - amt,
        assetUnits: { ...s.assetUnits, usd: newUnits },
        assetInvested: { ...s.assetInvested, usd: newInvested },
        assetBalances: { ...s.assetBalances, usd: currentValue },
        priceOverrides: { ...s.priceOverrides, usdVnd: Math.round(rateVnd) },
        months: { ...s.months, [key]: { ...cur, contributions } },
        transactions: [tx, ...s.transactions],
        investmentLog: [event, ...s.investmentLog],
      };
    });
    return { ok: true };
  },
  /** Override gold prices; revalue current holdings; append price-update record. */
  setGoldPrices(buyPriceVnd: number, sellPriceVnd: number, source: "manual" | "live-sync" = "manual") {
    if (buyPriceVnd <= 0 || sellPriceVnd <= 0) return { ok: false, error: "Invalid price" };
    set((s) => {
      const prevBuy = s.priceOverrides.goldBuy;
      const prevSell = s.priceOverrides.goldSell;
      const units = s.assetUnits.gold;
      const valueBefore = Math.round(units * (prevSell ?? sellPriceVnd));
      const valueAfter = Math.round(units * sellPriceVnd);
      const evt: PriceUpdateEvent = {
        id: crypto.randomUUID(), ts: Date.now(), asset: "gold",
        buyBefore: prevBuy, buyAfter: Math.round(buyPriceVnd),
        sellBefore: prevSell, sellAfter: Math.round(sellPriceVnd),
        unitsHeld: units, valueBefore, valueAfter,
        source,
      };
      return {
        ...s,
        priceOverrides: { ...s.priceOverrides, goldBuy: Math.round(buyPriceVnd), goldSell: Math.round(sellPriceVnd) },
        assetBalances: { ...s.assetBalances, gold: valueAfter },
        priceLog: [evt, ...s.priceLog],
      };
    });
    return { ok: true };
  },
  /** Override USD rate; revalue current holdings; append price-update record. */
  setUsdRate(rateVnd: number, source: "manual" | "live-sync" = "manual") {
    if (rateVnd <= 0) return { ok: false, error: "Invalid rate" };
    set((s) => {
      const prev = s.priceOverrides.usdVnd;
      const units = s.assetUnits.usd;
      const valueBefore = Math.round(units * (prev ?? rateVnd));
      const valueAfter = Math.round(units * rateVnd);
      const evt: PriceUpdateEvent = {
        id: crypto.randomUUID(), ts: Date.now(), asset: "usd",
        sellBefore: prev, sellAfter: Math.round(rateVnd),
        unitsHeld: units, valueBefore, valueAfter,
        source,
      };
      return {
        ...s,
        priceOverrides: { ...s.priceOverrides, usdVnd: Math.round(rateVnd) },
        assetBalances: { ...s.assetBalances, usd: valueAfter },
        priceLog: [evt, ...s.priceLog],
      };
    });
    return { ok: true };
  },
  /** Silent live-binding update: revalues holdings without writing a log
   *  entry. Used for real-time input → allocation/portfolio sync while the
   *  user is typing. Commit via setGoldPrices to write a log record. */
  previewGoldPrices(buyPriceVnd: number, sellPriceVnd: number) {
    if (buyPriceVnd <= 0 || sellPriceVnd <= 0) return;
    set((s) => ({
      ...s,
      priceOverrides: { ...s.priceOverrides, goldBuy: Math.round(buyPriceVnd), goldSell: Math.round(sellPriceVnd) },
      assetBalances: { ...s.assetBalances, gold: Math.round(s.assetUnits.gold * sellPriceVnd) },
    }));
  },
  previewUsdRate(rateVnd: number) {
    if (rateVnd <= 0) return;
    set((s) => ({
      ...s,
      priceOverrides: { ...s.priceOverrides, usdVnd: Math.round(rateVnd) },
      assetBalances: { ...s.assetBalances, usd: Math.round(s.assetUnits.usd * rateVnd) },
    }));
  },
  /** Sell gold (taels) at current sell price; returns VND to cash. */
  sellGold(taels: number, sellPriceVnd: number, key = currentMonthKey()) {
    if (!(taels > 0) || sellPriceVnd <= 0) return { ok: false, error: "Invalid input" };
    if (state.assetUnits.gold + 1e-9 < taels) return { ok: false, error: "Insufficient gold holdings" };
    const proceeds = Math.round(taels * sellPriceVnd);
    set((s) => {
      const prevUnits = s.assetUnits.gold;
      const prevInvested = s.assetInvested.gold;
      const avgCost = prevUnits > 0 ? prevInvested / prevUnits : 0;
      const investedReduction = Math.round(avgCost * taels);
      const newUnits = Math.max(0, prevUnits - taels);
      const newInvested = Math.max(0, prevInvested - investedReduction);
      const realized = Math.round((sellPriceVnd - avgCost) * taels);
      const ts = effectiveTsForMonth(key);
      const cur = ensureMonth(s, key);
      const contributions = { ...cur.contributions, gold: (cur.contributions.gold || 0) - proceeds };
      const tx: Tx = { id: crypto.randomUUID(), ts, merchant: `Gold sell — ${taels.toFixed(4)} tael`, category: "Investment", amount: proceeds };
      const event: InvestmentEvent = {
        id: crypto.randomUUID(), ts, kind: "asset-sell",
        asset: "Gold",
        amount: proceeds,
        detail: `${taels.toFixed(4)} tael @ ${Math.round(sellPriceVnd).toLocaleString("vi-VN")} ₫/tael`,
        monthKey: key,
        unitsHeldAtTx: newUnits,
        realizedPnL: realized,
        avgCostAtTx: Math.round(avgCost),
      };
      return {
        ...s,
        cash: s.cash + proceeds,
        assetUnits: { ...s.assetUnits, gold: newUnits },
        assetInvested: { ...s.assetInvested, gold: newInvested },
        assetBalances: { ...s.assetBalances, gold: Math.round(newUnits * sellPriceVnd) },
        months: { ...s.months, [key]: { ...cur, contributions } },
        transactions: [tx, ...s.transactions],
        investmentLog: [event, ...s.investmentLog],
      };
    });
    return { ok: true };
  },
  /** Sell USD at current rate; returns VND to cash. */
  sellUsd(usd: number, rateVnd: number, key = currentMonthKey()) {
    if (!(usd > 0) || rateVnd <= 0) return { ok: false, error: "Invalid input" };
    if (state.assetUnits.usd + 1e-9 < usd) return { ok: false, error: "Insufficient USD holdings" };
    const proceeds = Math.round(usd * rateVnd);
    set((s) => {
      const prevUnits = s.assetUnits.usd;
      const prevInvested = s.assetInvested.usd;
      const avgCost = prevUnits > 0 ? prevInvested / prevUnits : 0;
      const investedReduction = Math.round(avgCost * usd);
      const newUnits = Math.max(0, prevUnits - usd);
      const newInvested = Math.max(0, prevInvested - investedReduction);
      const realized = Math.round((rateVnd - avgCost) * usd);
      const ts = effectiveTsForMonth(key);
      const cur = ensureMonth(s, key);
      const contributions = { ...cur.contributions, usd: (cur.contributions.usd || 0) - proceeds };
      const tx: Tx = { id: crypto.randomUUID(), ts, merchant: `USD sell — $${usd.toFixed(2)}`, category: "Investment", amount: proceeds };
      const event: InvestmentEvent = {
        id: crypto.randomUUID(), ts, kind: "asset-sell",
        asset: "USD",
        amount: proceeds,
        detail: `$${usd.toFixed(2)} @ ${Math.round(rateVnd).toLocaleString("vi-VN")} ₫/USD`,
        monthKey: key,
        unitsHeldAtTx: newUnits,
        realizedPnL: realized,
        avgCostAtTx: Math.round(avgCost),
      };
      return {
        ...s,
        cash: s.cash + proceeds,
        assetUnits: { ...s.assetUnits, usd: newUnits },
        assetInvested: { ...s.assetInvested, usd: newInvested },
        assetBalances: { ...s.assetBalances, usd: Math.round(newUnits * rateVnd) },
        months: { ...s.months, [key]: { ...cur, contributions } },
        transactions: [tx, ...s.transactions],
        investmentLog: [event, ...s.investmentLog],
      };
    });
    return { ok: true };
  },
};

export function fmtVND(n: number) {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)}B ₫`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M ₫`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k ₫`;
  return `${n.toLocaleString("vi-VN")} ₫`;
}

export function parseVNDInput(value: string | number) {
  if (typeof value === "number") return Math.max(0, Math.round(value));
  const s = String(value).trim().toLowerCase().replace(/[,_\s]/g, "");
  if (!s) return 0;
  // Shorthand: 1k, 1.5m, 2b, 200tr (triệu), 1.5ty (tỷ)
  const m = s.match(/^(\d+(?:\.\d+)?)(k|m|b|tr|ty)?$/);
  if (m) {
    const n = parseFloat(m[1]);
    const mult =
      m[2] === "k" ? 1_000 :
      m[2] === "m" ? 1_000_000 :
      m[2] === "tr" ? 1_000_000 :
      m[2] === "b" ? 1_000_000_000 :
      m[2] === "ty" ? 1_000_000_000 : 1;
    return Math.max(0, Math.round(n * mult));
  }
  // Fallback: strip non-digits
  const raw = s.replace(/\D/g, "");
  return raw ? parseInt(raw, 10) : 0;
}

export function formatVNDInput(value: string | number) {
  const n = parseVNDInput(value);
  return n ? n.toLocaleString("en-US") : "";
}

export function portfolioValue(holdings: Holding[]) {
  return holdings.reduce((s, h) => s + h.shares * (STOCKS[h.ticker]?.last ?? 0), 0);
}
export function portfolioCost(holdings: Holding[]) {
  return holdings.reduce((s, h) => s + h.shares * h.avg, 0);
}

// ---- Derived helpers ----
export function monthlyIncomeFromSources(sources: IncomeSource[]) {
  return sources.filter((s) => s.active).reduce((sum, s) => sum + s.amount, 0);
}

// ---- Month key helpers ----
export function monthKeyOf(d: Date | number) {
  const x = typeof d === "number" ? new Date(d) : d;
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
}
export function currentMonthKey() { return monthKeyOf(new Date()); }
export function ensureMonth(s: FinanceState, key: string): MonthData {
  return s.months[key] ?? {
    income: 0, expense: 0,
    contributions: { stocks: 0, savings: 0, cash: 0, gold: 0, usd: 0, other: 0 },
  };
}
/** Sum contributions across stored months. If key omitted, returns totals across all months. */
export function sumContributions(months: Record<string, MonthData>, assetKey?: AllocationKey) {
  let total = 0;
  for (const m of Object.values(months)) {
    if (assetKey) total += m.contributions[assetKey] || 0;
    else total += Object.values(m.contributions).reduce((a, b) => a + (b || 0), 0);
  }
  return total;
}
/** Year-month keys from Jan of current year up to current month (inclusive). */
export function yearToDateMonthKeys() {
  const out: string[] = [];
  const now = new Date();
  for (let m = 0; m <= now.getMonth(); m++) {
    const d = new Date(now.getFullYear(), m, 1);
    out.push(monthKeyOf(d));
  }
  return out;
}
/** Month keys for a rolling window (default: last 24 months including current). */
export function recentMonthKeys(months = 24) {
  const out: string[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(monthKeyOf(d));
  }
  return out;
}
export function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}
/** Compare two YYYY-MM keys: returns true if a <= b. */
export function keyLte(a: string, b: string) { return a <= b; }
/** 0..11 index for a month key. */
export function monthIndex(key: string) {
  const [, m] = key.split("-").map(Number);
  return (m || 1) - 1;
}
/** Inclusive list of YYYY-MM keys from `from` to `to`. Empty if from > to. */
export function enumerateMonths(from: string, to: string) {
  if (from > to) return [];
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  const out: string[] = [];
  let y = fy, m = fm;
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}
export function monthBounds(key: string) {
  const [y, m] = key.split("-").map(Number);
  const start = new Date(y, (m || 1) - 1, 1).getTime();
  const end = new Date(y, (m || 1), 1).getTime();
  return { start, end };
}
/** Returns true when a month has either stored history or any transactions inside its bounds. */
export function hasMonthActivity(s: FinanceState, key: string) {
  if (s.months[key]) {
    const m = s.months[key];
    if ((m.income || 0) > 0 || (m.expense || 0) > 0) return true;
    const c = m.contributions || {};
    if (Object.values(c).some((v) => (v || 0) !== 0)) return true;
  }
  const { start, end } = monthBounds(key);
  for (const t of s.transactions) if (t.ts >= start && t.ts < end) return true;
  return false;
}
/** Filter `recentMonthKeys` result down to months that actually have data. */
export function activeMonthKeys(s: FinanceState, months = 12) {
  return recentMonthKeys(months).filter((k) => hasMonthActivity(s, k));
}
/** Cash balance as of the END of the given month, derived from transactions only. */
export function cashAtMonthEnd(s: FinanceState, key: string) {
  const { end } = monthBounds(key);
  // Current cash already reflects ALL transactions. Subtract those that occur after month end.
  const later = s.transactions.filter((t) => t.ts >= end).reduce((a, t) => a + t.amount, 0);
  return s.cash - later;
}
/** Timestamp to use when an action is recorded for a given month (end of month, clamped to now). */
export function effectiveTsForMonth(key: string) {
  const { end } = monthBounds(key);
  const now = Date.now();
  // Use just before month-end so it falls inside the month bucket; clamp to now for future months.
  return Math.min(end - 1000, now);
}
/** Compute income, expense, net for a given month using both stored history and transactions. */
export function monthStats(s: FinanceState, key: string) {
  const stored = s.months[key];
  const { start, end } = monthBounds(key);
  let txIncome = 0;
  let txExpense = 0;
  for (const t of s.transactions) {
    if (t.ts < start || t.ts >= end) continue;
    if (t.amount > 0 && t.category === "Income") txIncome += t.amount;
    else if (t.amount < 0 && t.category !== "Investment") txExpense += Math.abs(t.amount);
  }
  const income = Math.max(txIncome, stored?.income ?? 0);
  const expense = Math.max(txExpense, stored?.expense ?? 0);
  return { income, expense, net: income - expense };
}

export function startOfMonthTs(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), 1);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

/** Build monthly income / expense / net buckets for the last `months` months (incl current). */
export function monthlyBuckets(transactions: Tx[], sources: IncomeSource[], months = 6) {
  const recurring = monthlyIncomeFromSources(sources);
  const now = new Date();
  const buckets: { key: string; label: string; ts: number; income: number; expense: number; net: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: monthKeyOf(d),
      label: d.toLocaleDateString("en-US", { month: "short" }),
      ts: d.getTime(),
      income: 0, expense: 0, net: 0,
    });
  }
  for (const t of transactions) {
    const d = new Date(t.ts);
    const key = monthKeyOf(d);
    const b = buckets.find((x) => x.key === key);
    if (!b) continue;
    if (t.amount > 0 && t.category === "Income") b.income += t.amount;
    else if (t.amount < 0 && t.category !== "Investment") b.expense += Math.abs(t.amount);
  }
  // Merge user-entered monthly history (overrides if larger).
  const stored = state.months;
  for (const b of buckets) {
    const m = stored[b.key];
    if (m) {
      b.income = Math.max(b.income, m.income);
      b.expense = Math.max(b.expense, m.expense);
    }
    if (b.income < recurring) b.income = Math.max(b.income, recurring);
    b.net = b.income - b.expense;
  }
  // Drop months that have no data at all so charts don't show empty trailing months.
  return buckets.filter((b) => b.income > 0 || b.expense > 0 || !!stored[b.key]);
}

export type Tx = {
  id: string;
  date: string;
  merchant: string;
  category: "Food" | "Shopping" | "Education" | "Entertainment" | "Investment" | "Bills" | "Travel" | "Income";
  amount: number; // negative = expense, positive = income
};

export const transactions: Tx[] = [
  { id: "t1",  date: "Today",      merchant: "The Coffee House",     category: "Food",          amount: -65000 },
  { id: "t2",  date: "Today",      merchant: "Grab to office",       category: "Travel",        amount: -42000 },
  { id: "t3",  date: "Today",      merchant: "Spotify Premium",      category: "Entertainment", amount: -59000 },
  { id: "t4",  date: "Yesterday",  merchant: "Bach Hoa Xanh",        category: "Food",          amount: -284000 },
  { id: "t5",  date: "Yesterday",  merchant: "Shopee · headphones",  category: "Shopping",      amount: -1290000 },
  { id: "t6",  date: "Yesterday",  merchant: "FPT — buy 50 shares",  category: "Investment",    amount: -7250000 },
  { id: "t7",  date: "2 days ago", merchant: "EVN electricity",      category: "Bills",         amount: -612000 },
  { id: "t8",  date: "2 days ago", merchant: "Coursera · React",     category: "Education",     amount: -890000 },
  { id: "t9",  date: "3 days ago", merchant: "Salary · Monthly",     category: "Income",        amount: 32500000 },
  { id: "t10", date: "4 days ago", merchant: "Highlands Coffee",     category: "Food",          amount: -55000 },
  { id: "t11", date: "5 days ago", merchant: "CGV cinema",           category: "Entertainment", amount: -180000 },
  { id: "t12", date: "6 days ago", merchant: "VNM — buy 30 shares",  category: "Investment",    amount: -2310000 },
];

export const netWorthSeries = [
  { m: "Jan", v: 42 }, { m: "Feb", v: 48 }, { m: "Mar", v: 46 },
  { m: "Apr", v: 55 }, { m: "May", v: 61 }, { m: "Jun", v: 70 },
  { m: "Jul", v: 78 }, { m: "Aug", v: 86 }, { m: "Sep", v: 95 },
  { m: "Oct", v: 108 },
];

export const cashflowSeries = [
  { m: "May", income: 28.5, expense: 16.2 },
  { m: "Jun", income: 30.1, expense: 18.4 },
  { m: "Jul", income: 30.5, expense: 17.8 },
  { m: "Aug", income: 31.0, expense: 19.5 },
  { m: "Sep", income: 32.0, expense: 18.1 },
  { m: "Oct", income: 32.5, expense: 18.9 },
];

export const expenseBreakdown = [
  { name: "Food",          value: 4.8, color: "oklch(0.55 0.12 175)" },
  { name: "Shopping",      value: 3.6, color: "oklch(0.32 0.05 255)" },
  { name: "Bills",         value: 3.2, color: "oklch(0.78 0.15 75)" },
  { name: "Travel",        value: 2.1, color: "oklch(0.62 0.18 25)" },
  { name: "Entertainment", value: 1.9, color: "oklch(0.86 0.13 165)" },
  { name: "Education",     value: 1.4, color: "oklch(0.5 0.03 250)" },
  { name: "Investment",    value: 1.9, color: "oklch(0.7 0.16 160)" },
];

export const goals = [
  { id: "g1", name: "Emergency fund",   target: 60_000_000,  current: 42_500_000, deadline: "Dec 2025", emoji: "🛟" },
  { id: "g2", name: "MacBook Pro M4",   target: 52_000_000,  current: 18_900_000, deadline: "Mar 2026", emoji: "💻" },
  { id: "g3", name: "Da Lat trip",      target: 8_000_000,   current: 5_440_000,  deadline: "Feb 2026", emoji: "🌲" },
  { id: "g4", name: "Study abroad",     target: 200_000_000, current: 28_000_000, deadline: "Sep 2027", emoji: "🎓" },
];

export const portfolio = [
  { ticker: "FPT", shares: 220, avg: 132_000, last: 145_500, sector: "Tech",     color: "oklch(0.55 0.12 175)" },
  { ticker: "VCB", shares: 180, avg:  88_500, last:  93_800, sector: "Banking",  color: "oklch(0.32 0.05 255)" },
  { ticker: "HPG", shares: 600, avg:  26_300, last:  28_450, sector: "Steel",    color: "oklch(0.78 0.15 75)" },
  { ticker: "VNM", shares: 250, avg:  72_400, last:  76_900, sector: "Consumer", color: "oklch(0.86 0.13 165)" },
  { ticker: "MWG", shares: 140, avg:  52_100, last:  61_700, sector: "Retail",   color: "oklch(0.62 0.18 25)" },
];

export const aiInsights = [
  { tone: "warn",    text: "You spent 23% more on dining this week than last week — mostly evening Grab orders." },
  { tone: "good",    text: "Great job — you've kept your savings streak for 12 days straight. +50 XP." },
  { tone: "neutral", text: "Your portfolio is 30% in tech (FPT). Consider trimming if it grows past 35%." },
  { tone: "tip",     text: "If you move 1.5M ₫/month into your Emergency fund, you'll hit your goal 2 months earlier." },
];

export function fmtVND(n: number) {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B ₫`;
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M ₫`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(0)}k ₫`;
  return `${n.toLocaleString("vi-VN")} ₫`;
}
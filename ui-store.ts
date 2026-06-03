import { useSyncExternalStore } from "react";

export type Lang = "en" | "vi";
export type Theme = "light" | "dark";
export type User = { name: string } | null;

type UI = { theme: Theme; lang: Lang; user: User; expectedTarget: number };

const KEY = "finly:ui:v1";
const initial: UI = { theme: "light", lang: "en", user: null, expectedTarget: 20_000_000 };

function load(): UI {
  if (typeof window === "undefined") return initial;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial;
    return { ...initial, ...JSON.parse(raw), lang: "en" };
  } catch { return initial; }
}

let state: UI = load();
const listeners = new Set<() => void>();

function applyTheme(t: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", t === "dark");
}

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}
function set(u: (s: UI) => UI) { state = u(state); persist(); applyTheme(state.theme); listeners.forEach((l) => l()); }

if (typeof window !== "undefined") applyTheme(state.theme);

export const ui = {
  toggleTheme() { set((s) => ({ ...s, theme: s.theme === "light" ? "dark" : "light" })); },
  setLang(_lang: Lang) { /* language locked to English */ },
  toggleLang() { /* language locked to English */ },
  signIn(name: string) { set((s) => ({ ...s, user: { name: name.trim() || "Friend" } })); },
  signOut() { set((s) => ({ ...s, user: null })); },
  setExpectedTarget(n: number) { set((s) => ({ ...s, expectedTarget: Math.max(0, Math.round(n)) })); },
};

export function useUI() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => state,
    () => state,
  );
}

const dict: Record<string, { en: string; vi: string }> = {
  niceDay: { en: "Nice day", vi: "Ngày tốt lành" },
  welcomeBack: { en: "Welcome back", vi: "Chào mừng trở lại" },
  hi: { en: "Hi", vi: "Xin chào" },
  friend: { en: "friend", vi: "bạn" },
  searchPh: { en: "Search transactions, goals…", vi: "Tìm giao dịch, mục tiêu…" },
  backSite: { en: "← Back to site", vi: "← Về trang chủ" },
  expectedNetIncome: { en: "Expected net income (this month)", vi: "Net income kỳ vọng (tháng này)" },
  current: { en: "Current", vi: "Hiện tại" },
  remaining: { en: "Remaining to goal", vi: "Còn thiếu" },
  achieved: { en: "Crushed it! 🔥", vi: "Tuyệt vời! 🔥" },
  signIn: { en: "Sign in", vi: "Đăng nhập" },
  signOut: { en: "Sign out", vi: "Đăng xuất" },
  overview: { en: "Overview", vi: "Tổng quan" },
  transactions: { en: "Cash flows", vi: "Dòng tiền" },
  goals: { en: "Goals", vi: "Mục tiêu" },
  investments: { en: "Investments", vi: "Đầu tư" },
  aiCoach: { en: "AI Coach", vi: "AI Coach" },
  achievements: { en: "Achievements", vi: "Thành tựu" },
  settings: { en: "Settings", vi: "Cài đặt" },
};

const more: Record<string, { en: string; vi: string }> = {
  // StatCards
  totalBalance: { en: "Total balance", vi: "Tổng tài sản" },
  totalBalanceSub: { en: "Cash + invest + goals", vi: "Tiền mặt + đầu tư + mục tiêu" },
  cashAvailable: { en: "Cash available", vi: "Tiền mặt khả dụng" },
  cashAvailableSub: { en: "Spend & trade from here", vi: "Chi tiêu & giao dịch từ đây" },
  monthlyIncome: { en: "Monthly income", vi: "Thu nhập hàng tháng" },
  monthlyIncomeSub: { en: "Salary + side income", vi: "Lương + thu nhập phụ" },
  monthlyExpense: { en: "Monthly expense", vi: "Chi tiêu hàng tháng" },
  thisMonth: { en: "This month", vi: "Tháng này" },
  netIncome: { en: "Net income", vi: "Thu nhập ròng" },
  incomeMinusExpense: { en: "Income − Expense", vi: "Thu − Chi" },
  investmentsLabel: { en: "Investments", vi: "Đầu tư" },
  stocksCount: { en: "stocks", vi: "cổ phiếu" },
  savingsGoals: { en: "Savings goals", vi: "Mục tiêu tiết kiệm" },
  goalsCount: { en: "goals", vi: "mục tiêu" },
  resetDemo: { en: "Reset demo data", vi: "Đặt lại dữ liệu demo" },
  resetConfirm: { en: "Reset all data to demo defaults?", vi: "Đặt lại toàn bộ dữ liệu về mặc định?" },
  // NetWorth
  netWorth: { en: "Net worth", vi: "Giá trị ròng" },
  days30: { en: "30 days", vi: "30 ngày" },
  cash: { en: "Cash", vi: "Tiền mặt" },
  invest: { en: "Invest", vi: "Đầu tư" },
  goalsShort: { en: "Goals", vi: "Mục tiêu" },
  // Expense donut / Cashflow
  expenseBreakdown: { en: "Expense breakdown", vi: "Phân tích chi tiêu" },
  thisMonthTotal: { en: "this month", vi: "tháng này" },
  cashflow: { en: "Cashflow", vi: "Dòng tiền" },
  incomeVsExpense6: { en: "Income vs expense (6 months)", vi: "Thu vs chi (6 tháng)" },
  income: { en: "Income", vi: "Thu nhập" },
  expense: { en: "Expense", vi: "Chi tiêu" },
  incomeVsExpense: { en: "Income vs Expense", vi: "Thu nhập vs Chi tiêu" },
  compareGap: { en: "Compare the gap each month", vi: "So sánh chênh lệch mỗi tháng" },
  // Transactions
  recentActivity: { en: "Recent activity", vi: "Hoạt động gần đây" },
  searchShort: { en: "Search…", vi: "Tìm…" },
  noTxFilter: { en: "No transactions match your filter.", vi: "Không có giao dịch khớp bộ lọc." },
  all: { en: "All", vi: "Tất cả" },
  // Goals
  savingGoals: { en: "Saving goals", vi: "Mục tiêu tiết kiệm" },
  stayOnTrack: { en: "Stay on track", vi: "Đi đúng hướng" },
  newGoal: { en: "New goal", vi: "Mục tiêu mới" },
  cancel: { en: "Cancel", vi: "Hủy" },
  goalName: { en: "Goal name", vi: "Tên mục tiêu" },
  targetAmount: { en: "Target ₫", vi: "Mục tiêu ₫" },
  amount: { en: "Amount ₫", vi: "Số tiền ₫" },
  save: { en: "Save", vi: "Lưu" },
  addMoney: { en: "+ Add money", vi: "+ Thêm tiền" },
  noGoalsYet: { en: "No goals yet — create your first savings goal to stay motivated.", vi: "Chưa có mục tiêu — tạo mục tiêu đầu tiên để giữ động lực." },
  // Portfolio
  investmentPortfolio: { en: "Investment portfolio", vi: "Danh mục đầu tư" },
  noHoldings: { en: "No holdings yet. Use the trade panel below to buy your first Vietnamese stock.", vi: "Chưa có cổ phiếu. Dùng bảng giao dịch bên dưới để mua cổ phiếu Việt Nam đầu tiên." },
  // AddExpense
  quickAdd: { en: "Quick add", vi: "Thêm nhanh" },
  trackMoney: { en: "Track money in & out", vi: "Theo dõi tiền vào & ra" },
  smartHint: { en: 'Try "Coffee 45k" or "+5M bonus"', vi: 'Thử "Cà phê 45k" hoặc "+5M thưởng"' },
  category: { en: "Category", vi: "Hạng mục" },
  auto: { en: "Auto", vi: "Tự động" },
  add: { en: "Add", vi: "Thêm" },
  // StockTrade
  tradeStocks: { en: "Trade stocks", vi: "Giao dịch cổ phiếu" },
  buySellShares: { en: "Buy or sell shares", vi: "Mua hoặc bán cổ phiếu" },
  buy: { en: "Buy", vi: "Mua" },
  sell: { en: "Sell", vi: "Bán" },
  shares: { en: "Shares", vi: "Số cp" },
  // IncomeSources
  monthlyIncomeSources: { en: "Monthly income sources", vi: "Nguồn thu hàng tháng" },
  totalPerMonth: { en: "Total / month", vi: "Tổng / tháng" },
  noIncomeYet: { en: "No income sources yet — add your salary or a freelance gig.", vi: "Chưa có nguồn thu — thêm lương hoặc công việc tự do." },
  recurringHint: { en: "Recurring income is auto-credited each month for charts & projections.", vi: "Thu nhập định kỳ sẽ được tự động ghi nhận mỗi tháng." },
  // NetIncomeChart
  netIncomeThisMonth: { en: "Income − Expense · this month", vi: "Thu − Chi · tháng này" },
  // Allocation
  netIncomeAllocation: { en: "Net Income Allocation", vi: "Phân bổ thu nhập ròng" },
  planSplit: { en: "Plan how to split your surplus", vi: "Lên kế hoạch phân bổ phần dư" },
  reset: { en: "Reset", vi: "Đặt lại" },
  // Investment Planner
  stockInvestmentPlan: { en: "Stock Investment Plan", vi: "Kế hoạch đầu tư cổ phiếu" },
  // Achievements
  yourAchievements: { en: "Your Achievements", vi: "Thành tựu của bạn" },
  // AICoach
  askCoach: { en: "Ask the coach a question", vi: "Hỏi AI Coach một câu" },
  // Settings dialog
  settingsTitle: { en: "Settings", vi: "Cài đặt" },
  profile: { en: "Profile", vi: "Hồ sơ" },
  yourName: { en: "Your name", vi: "Tên của bạn" },
  appearance: { en: "Appearance", vi: "Giao diện" },
  theme: { en: "Theme", vi: "Chủ đề" },
  light: { en: "Light", vi: "Sáng" },
  dark: { en: "Dark", vi: "Tối" },
  language: { en: "Language", vi: "Ngôn ngữ" },
  english: { en: "English", vi: "Tiếng Anh" },
  vietnamese: { en: "Vietnamese", vi: "Tiếng Việt" },
  finance: { en: "Finance", vi: "Tài chính" },
  data: { en: "Data", vi: "Dữ liệu" },
  resetData: { en: "Reset all data", vi: "Đặt lại toàn bộ dữ liệu" },
  close: { en: "Close", vi: "Đóng" },
  notSignedIn: { en: "Not signed in", vi: "Chưa đăng nhập" },
};
Object.assign(dict, more);
export function t(key: string, lang: Lang) {
  return (dict as Record<string, { en: string; vi: string }>)[key]?.[lang] ?? key;
}

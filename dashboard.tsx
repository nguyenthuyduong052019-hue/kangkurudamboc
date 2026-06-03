import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, Search, Moon, Sun, Menu } from "lucide-react";
import { Sidebar, SidebarInner } from "@/components/dashboard/Sidebar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useMounted } from "@/hooks/use-mounted";
import { ExpenseDonut, RevenueDonut } from "@/components/dashboard/ExpenseDonut";
import { CashflowChart } from "@/components/dashboard/CashflowChart";
import { Transactions } from "@/components/dashboard/Transactions";
import { OverviewStats } from "@/components/dashboard/OverviewStats";
import { MonthNetIncomeChart, MonthNetOnlyChart } from "@/components/dashboard/MonthNetIncomeChart";
import { NetIncomeTrendChart, CashAvailableTrendChart, MonthlyFiguresTable } from "@/components/dashboard/OverviewTrends";
import { MonthCategoryPies } from "@/components/dashboard/MonthCategoryPies";
import { MonthlyIncomeInput } from "@/components/dashboard/MonthlyIncomeInput";
import { MonthlyExpenseInput } from "@/components/dashboard/MonthlyExpenseInput";
import { DepartmentBudgets } from "@/components/dashboard/DepartmentBudgets";
import { AllocationPanel } from "@/components/dashboard/AllocationPanel";
import { PortfolioPrediction } from "@/components/dashboard/PortfolioPrediction";
import { StockPurchase } from "@/components/dashboard/StockPurchase";
import { StockHoldingsHistory } from "@/components/dashboard/StockHoldingsHistory";
import { StockWeightBreakdown } from "@/components/dashboard/StockWeightBreakdown";
import { useUI, ui, t } from "@/lib/ui-store";
import { useFinance, fmtVND, currentMonthKey, monthLabel, recentMonthKeys } from "@/lib/finance-store";
import { finance } from "@/lib/finance-store";
import { maybeSeedBusiness2026 } from "@/lib/seed-data";
import { PiggyChat } from "@/components/dashboard/PiggyChat";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — finly" },
      { name: "description", content: "Track net worth, spending, goals and investments in one beautiful dashboard." },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { lang, theme, user } = useUI();
  const { transactions } = useFinance();
  const mounted = useMounted();
  const name = mounted ? (user?.name || (lang === "vi" ? "bạn" : "Friend")) : (lang === "vi" ? "bạn" : "Friend");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Active tab follows URL hash. Init to "overview" to keep SSR == first client render,
  // then sync actual hash after mount to avoid hydration mismatches.
  const getHash = () => (typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "") || "overview";
  const [tab, setTab] = useState<string>("overview");
  useEffect(() => {
    setTab(getHash());
    const onHash = () => setTab(getHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // One-time seed of Jan–May 2026 business data
  useEffect(() => {
    const FLAG = "finly:seed:2026-jan-may:v3";
    if (typeof window === "undefined") return;
    if (localStorage.getItem(FLAG)) return;
    finance.reset();
    maybeSeedBusiness2026();
  }, []);

  // Per-tab month selectors (default: current month)
  const [txMonth, setTxMonth] = useState(currentMonthKey());
  const [allocMonth, setAllocMonth] = useState(currentMonthKey());
  const [stockMonth, setStockMonth] = useState(currentMonthKey());
  const [deptMonth, setDeptMonth] = useState(currentMonthKey());
  const [invSub, setInvSub] = useState<"allocation" | "stocks" | "prediction">("allocation");
  const monthKeys = recentMonthKeys(12);

  return (
    <div className="flex min-h-screen bg-hero">
      <Sidebar />
      <main className="flex-1 px-4 pb-16 pt-4 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          {/* Mobile hamburger */}
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <button
                aria-label="Open navigation"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border/60 bg-card lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <SidebarInner onNavigate={() => setMobileNavOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">{t("niceDay", lang)}</p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t("welcomeBack", lang)}, {name} 👋
            </h1>
          </div>
          <div className="hidden items-center gap-2 rounded-xl border border-border/60 bg-card px-3 py-2 sm:flex">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input placeholder={t("searchPh", lang)} className="w-56 bg-transparent text-sm outline-none" />
          </div>
          <button
            onClick={() => ui.toggleTheme()}
            title="Toggle theme"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border/60 bg-card"
          >
            {mounted ? (
              theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <Popover>
            <PopoverTrigger asChild>
              <button className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border/60 bg-card">
                <Bell className="h-4 w-4" />
                {transactions.length > 0 && <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-mint" />}
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0">
              <div className="border-b border-border/60 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{lang === "vi" ? "Giao dịch gần đây" : "Recent transactions"}</p>
              </div>
              <ul className="divide-y divide-border/60">
                {transactions.slice(0, 3).map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{t.merchant}</p>
                      <p className="text-[11px] text-muted-foreground">{t.category} · {new Date(t.ts).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
                    </div>
                    <p className={`text-sm font-semibold tabular-nums ${t.amount > 0 ? "text-success" : "text-foreground"}`}>
                      {t.amount > 0 ? "+" : ""}{fmtVND(t.amount)}
                    </p>
                  </li>
                ))}
                {transactions.length === 0 && <li className="p-4 text-center text-xs text-muted-foreground">{lang === "vi" ? "Chưa có giao dịch." : "No transactions yet."}</li>}
              </ul>
            </PopoverContent>
          </Popover>
          <Link to="/" className="hidden text-xs text-muted-foreground hover:text-foreground sm:inline">
            {t("backSite", lang)}
          </Link>
        </div>

        <div className="space-y-5">
          {tab === "overview" && (
            <>
              <OverviewStats month={currentMonthKey()} showSelector={false} />
              <CashflowChart />
              <div className="grid gap-5 md:grid-cols-2">
                <NetIncomeTrendChart />
                <CashAvailableTrendChart />
              </div>
              <MonthlyFiguresTable />
              <div className="space-y-5">
                <RevenueDonut />
                <ExpenseDonut />
              </div>
            </>
          )}

          {tab === "transactions" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium text-muted-foreground">Recording into month:</p>
                <select value={txMonth} onChange={(e) => setTxMonth(e.target.value)}
                  className="rounded-xl border border-border/60 bg-card px-3 py-1.5 text-xs outline-none">
                  {monthKeys.map((k) => <option key={k} value={k}>{monthLabel(k)}</option>)}
                </select>
              </div>
              <OverviewStats month={txMonth} onMonthChange={setTxMonth} showSelector={false} />
              <div className="grid gap-5 md:grid-cols-2">
                <MonthlyIncomeInput month={txMonth} />
                <MonthlyExpenseInput month={txMonth} />
              </div>
              <MonthNetIncomeChart month={txMonth} />
              <MonthNetOnlyChart month={txMonth} />
              <MonthCategoryPies month={txMonth} />
              <Transactions month={txMonth} />
            </div>
          )}

          {tab === "investments" && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {(["allocation", "stocks", "prediction"] as const).map((k) => (
                  <button key={k} onClick={() => setInvSub(k)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${invSub === k ? "bg-foreground text-background" : "bg-accent text-muted-foreground hover:text-foreground"}`}>
                    {k === "allocation" ? "Allocation" : k === "stocks" ? "Stock Investment" : "Portfolio Prediction"}
                  </button>
                ))}
              </div>
              {invSub === "allocation" && (
                <AllocationPanel month={allocMonth} onMonthChange={setAllocMonth} />
              )}
              {invSub === "stocks" && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-medium text-muted-foreground">Recording purchases into:</p>
                    <select value={stockMonth} onChange={(e) => setStockMonth(e.target.value)}
                      className="rounded-xl border border-border/60 bg-card px-3 py-1.5 text-xs outline-none">
                      {monthKeys.map((k) => <option key={k} value={k}>{monthLabel(k)}</option>)}
                    </select>
                  </div>
                  <StockPurchase month={stockMonth} />
                  <StockHoldingsHistory />
                  <StockWeightBreakdown />
                </>
              )}
              {invSub === "prediction" && (
                <PortfolioPrediction />
              )}
            </div>
          )}

          {tab === "departments" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium text-muted-foreground">Budget month:</p>
                <select value={deptMonth} onChange={(e) => setDeptMonth(e.target.value)}
                  className="rounded-xl border border-border/60 bg-card px-3 py-1.5 text-xs outline-none">
                  {monthKeys.map((k) => <option key={k} value={k}>{monthLabel(k)}</option>)}
                </select>
              </div>
              <DepartmentBudgets month={deptMonth} />
            </div>
          )}

        </div>
      </main>
      <PiggyChat />
    </div>
  );
}

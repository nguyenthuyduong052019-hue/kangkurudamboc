import { useEffect, useMemo, useState } from "react";
import { Users, Building2, Zap, Package, Megaphone, Code2, Plane, Receipt, TrendingUp, Banknote, PiggyBank, Box, Search } from "lucide-react";
import { useFinance, fmtVND, monthBounds, monthLabel, type Category } from "@/lib/finance-store";
import { useUI, t } from "@/lib/ui-store";

const icons: Record<Category, any> = {
  Payroll: Users, Rent: Building2, Utilities: Zap, Supplies: Package,
  Marketing: Megaphone, Software: Code2, Travel: Plane, Taxes: Receipt,
  Bills: Receipt, Other: Box, Investment: TrendingUp, Income: Banknote,
  Savings: PiggyBank,
};
const colors: Record<Category, string> = {
  Payroll: "oklch(0.62 0.18 25)", Rent: "oklch(0.5 0.03 250)",
  Utilities: "oklch(0.78 0.15 75)", Supplies: "oklch(0.72 0.14 50)",
  Marketing: "oklch(0.65 0.18 320)", Software: "oklch(0.55 0.12 175)",
  Travel: "oklch(0.86 0.13 165)", Taxes: "oklch(0.32 0.05 255)",
  Bills: "oklch(0.5 0.03 250)", Other: "oklch(0.7 0.05 295)",
  Investment: "oklch(0.7 0.16 160)", Income: "oklch(0.7 0.16 160)",
  Savings: "oklch(0.6 0.13 200)",
};

function relTime(ts: number) {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60_000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} days ago`;
  return new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function Transactions({ month }: { month?: string }) {
  const { lang } = useUI();
  const { transactions } = useFinance();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("All");
  const [flow, setFlow] = useState<"all" | "income" | "expense">("all");

  const bounds = month ? monthBounds(month) : null;

  // Pool restricted by month + flow, used to derive category options dynamically
  const flowPool = transactions.filter(
    (t) =>
      (!bounds || (t.ts >= bounds.start && t.ts < bounds.end)) &&
      (flow === "all" || (flow === "income" ? t.amount > 0 : t.amount < 0)),
  );

  const dynamicCategories = useMemo(() => {
    const key = (t: typeof flowPool[number]) =>
      flow === "all" ? (t.category as string) : (t.merchant || (t.category as string));
    const set = new Set<string>();
    flowPool.forEach((t) => set.add(key(t)));
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [flowPool, flow]);

  // Reset cat if it no longer exists in current pool
  useEffect(() => {
    if (cat !== "All" && !dynamicCategories.includes(cat)) setCat("All");
  }, [cat, dynamicCategories]);

  const matchesCat = (t: typeof flowPool[number]) => {
    if (cat === "All") return true;
    if (flow === "all") return t.category === cat;
    return (t.merchant || t.category) === cat;
  };

  const filtered = transactions.filter(
    (t) =>
      (!bounds || (t.ts >= bounds.start && t.ts < bounds.end)) &&
      (flow === "all" || (flow === "income" ? t.amount > 0 : t.amount < 0)) &&
      matchesCat(t) &&
      (q === "" || t.merchant.toLowerCase().includes(q.toLowerCase())),
  ).sort((a, b) => b.ts - a.ts);

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-lg font-semibold">Cash flows {month ? `· ${monthLabel(month)}` : ""} ({filtered.length})</p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("searchShort", lang)}
            className="w-44 rounded-lg border border-border/60 bg-background py-1.5 pl-7 pr-2 text-sm outline-none focus:border-foreground/30"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {([
          { k: "all", label: "All flow" },
          { k: "income", label: "Income records" },
          { k: "expense", label: "Expense records" },
        ] as const).map((f) => (
          <button
            key={f.k}
            onClick={() => setFlow(f.k)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              flow === f.k
                ? f.k === "income"
                  ? "bg-success text-background"
                  : f.k === "expense"
                  ? "bg-destructive text-background"
                  : "bg-foreground text-background"
                : "bg-accent text-muted-foreground hover:text-foreground"
            }`}
          >
            {f.label}
          </button>
        ))}
        <span className="mx-1 h-5 w-px self-center bg-border" />
        {dynamicCategories.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              cat === c ? "bg-foreground text-background" : "bg-accent text-muted-foreground hover:text-foreground"
            }`}
          >
            {c === "All" ? t("all", lang) : c}
          </button>
        ))}
      </div>

      <ul className="mt-4 max-h-[420px] divide-y divide-border/60 overflow-y-auto">
        {filtered.map((t) => {
          const Icon = icons[t.category];
          const positive = t.amount > 0;
          return (
            <li key={t.id} className="flex items-center gap-3 py-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ background: colors[t.category] + "29", boxShadow: `inset 0 0 0 1px ${colors[t.category]}33` }}
              >
                <Icon className="h-4 w-4" style={{ color: colors[t.category] }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{t.merchant}</p>
                <p className="text-xs text-muted-foreground">{t.category} · {relTime(t.ts)}</p>
              </div>
              <p className={`text-sm font-semibold tabular-nums ${positive ? "text-success" : "text-foreground"}`}>
                {positive ? "+" : ""}{fmtVND(t.amount)}
              </p>
            </li>
          );
        })}
        {filtered.length === 0 && (
          <li className="py-8 text-center text-sm text-muted-foreground">{t("noTxFilter", lang)}</li>
        )}
      </ul>
    </div>
  );
}

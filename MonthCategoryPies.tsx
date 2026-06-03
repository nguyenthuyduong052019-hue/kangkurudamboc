import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useFinance, fmtVND, monthBounds, monthLabel } from "@/lib/finance-store";

const PALETTE = [
  "oklch(0.7 0.16 160)",
  "oklch(0.62 0.22 25)",
  "oklch(0.78 0.16 85)",
  "oklch(0.55 0.12 175)",
  "oklch(0.6 0.13 200)",
  "oklch(0.65 0.18 320)",
  "oklch(0.5 0.03 250)",
  "oklch(0.72 0.14 50)",
];

function aggregate(transactions: any[], start: number, end: number, kind: "income" | "expense") {
  const totals = new Map<string, number>();
  for (const t of transactions) {
    if (t.ts < start || t.ts >= end) continue;
    if (kind === "income") {
      if (t.amount > 0 && t.category === "Income") {
        totals.set(t.merchant, (totals.get(t.merchant) ?? 0) + t.amount);
      }
    } else {
      if (t.amount < 0 && t.category !== "Investment") {
        totals.set(t.merchant, (totals.get(t.merchant) ?? 0) + Math.abs(t.amount));
      }
    }
  }
  return Array.from(totals.entries()).map(([name, value], i) => ({ name, value, color: PALETTE[i % PALETTE.length] }));
}

function PieCard({ title, data }: { title: string; data: { name: string; value: number; color: string }[] }) {
  const total = data.reduce((s, e) => s + e.value, 0);
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-muted-foreground tabular-nums">{fmtVND(total)}</p>
      </div>
      {data.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-border/60 bg-background/60 p-6 text-center text-xs text-muted-foreground">
          No data for this month.
        </p>
      ) : (
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2} stroke="none">
                  {data.map((e) => <Cell key={e.name} fill={e.color} />)}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }}
                  itemStyle={{ color: "var(--popover-foreground)" }}
                  labelStyle={{ color: "var(--popover-foreground)", fontWeight: 600, marginBottom: 2 }}
                  formatter={(v: number, name: string) => [fmtVND(v), name]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="flex flex-col justify-center gap-1.5 text-xs">
            {data.map((e) => (
              <li key={e.name} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: e.color }} />
                  <span className="truncate text-foreground/90">{e.name}</span>
                </span>
                <span className="tabular-nums text-muted-foreground shrink-0">
                  {((e.value / total) * 100).toFixed(0)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function MonthCategoryPies({ month }: { month: string }) {
  const { transactions } = useFinance();
  const { start, end } = monthBounds(month);
  const income = aggregate(transactions, start, end, "income");
  const expense = aggregate(transactions, start, end, "expense");
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">Category breakdown — {monthLabel(month)}</p>
      <div className="grid gap-5 md:grid-cols-2">
        <PieCard title="Income by category" data={income} />
        <PieCard title="Expense by category" data={expense} />
      </div>
    </div>
  );
}
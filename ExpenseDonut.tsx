import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useFinance, fmtVND } from "@/lib/finance-store";

const PALETTE = [
  "oklch(0.78 0.15 75)", "oklch(0.62 0.18 25)", "oklch(0.55 0.12 175)",
  "oklch(0.5 0.03 250)", "oklch(0.86 0.13 165)", "oklch(0.6 0.13 200)",
  "oklch(0.65 0.18 320)", "oklch(0.72 0.14 50)", "oklch(0.32 0.05 255)",
  "oklch(0.7 0.16 160)",
];
function colorFor(name: string, i: number) { void name; return PALETTE[i % PALETTE.length]; }

function BreakdownDonut({ kind }: { kind: "expense" | "revenue" }) {
  const { transactions } = useFinance();
  const totals = new Map<string, number>();
  for (const t of transactions) {
    if (t.category === "Investment") continue;
    if (kind === "expense") {
      if (t.amount >= 0) continue;
      totals.set(t.category, (totals.get(t.category) ?? 0) + Math.abs(t.amount));
    } else {
      if (t.amount <= 0 || t.category !== "Income") continue;
      totals.set(t.merchant, (totals.get(t.merchant) ?? 0) + t.amount);
    }
  }
  const data = Array.from(totals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, value], i) => ({ name, value, color: colorFor(name, i) }));
  const total = data.reduce((s, e) => s + e.value, 0);
  const title = kind === "expense" ? "Expense breakdown" : "Revenue breakdown";
  const sub = kind === "expense" ? "By category · all months" : "By source · all months";
  const centerLabel = kind === "expense" ? "Spent" : "Earned";

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <p className="mt-1 text-lg font-semibold">{sub}</p>
        </div>
        <p className="text-sm text-muted-foreground">Total <span className="font-semibold text-foreground tabular-nums">{fmtVND(total)}</span></p>
      </div>

      {data.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-border/60 bg-background/60 p-6 text-center text-xs text-muted-foreground">
          No {kind === "expense" ? "expenses" : "revenue"} recorded yet.
        </p>
      ) : (
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <div className="relative h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none">
                  {data.map((e) => <Cell key={e.name} fill={e.color} />)}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }}
                  itemStyle={{ color: "var(--popover-foreground)" }}
                  labelStyle={{ color: "var(--popover-foreground)", fontWeight: 600, marginBottom: 2 }}
                  formatter={(v: number, name: string) => [`${fmtVND(v)} · ${centerLabel}`, name]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs text-muted-foreground">{centerLabel}</span>
              <span className="text-lg font-bold tracking-tight tabular-nums">{fmtVND(total)}</span>
            </div>
          </div>

          <ul className="flex flex-col justify-center gap-2 text-sm">
            {data.map((e) => (
              <li key={e.name} className="grid grid-cols-[1fr_6.5rem_3rem] items-center gap-2">
                <span className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: e.color }} />
                  <span className="truncate text-foreground/90">{e.name}</span>
                </span>
                <span className="text-right tabular-nums text-muted-foreground">{fmtVND(e.value)}</span>
                <span className="text-right tabular-nums text-muted-foreground">{((e.value / total) * 100).toFixed(0)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function ExpenseDonut() { return <BreakdownDonut kind="expense" />; }
export function RevenueDonut() { return <BreakdownDonut kind="revenue" />; }

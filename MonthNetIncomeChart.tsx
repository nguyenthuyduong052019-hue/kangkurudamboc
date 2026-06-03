import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine, Legend } from "recharts";
import { useFinance, fmtVND, monthBounds, monthLabel, monthStats } from "@/lib/finance-store";

const INCOME_COLOR = "oklch(0.7 0.16 160)"; // green
const EXPENSE_COLOR = "oklch(0.62 0.22 25)"; // red
const NET_COLOR = "oklch(0.78 0.16 85)"; // yellow/amber

function buildDaily(s: ReturnType<typeof useFinance>, month: string) {
  const { start, end } = monthBounds(month);
  const days = Math.round((end - start) / 86400_000);
  return Array.from({ length: days }, (_, i) => {
    const dayStart = start + i * 86400_000;
    const dayEnd = dayStart + 86400_000;
    let inc = 0, exp = 0;
    for (const t of s.transactions) {
      if (t.ts < dayStart || t.ts >= dayEnd) continue;
      if (t.amount > 0 && t.category === "Income") inc += t.amount;
      else if (t.amount < 0 && t.category !== "Investment") exp += Math.abs(t.amount);
    }
    return {
      d: String(i + 1),
      income: +(inc / 1_000_000).toFixed(2),
      expense: +(exp / 1_000_000).toFixed(2),
      net: +((inc - exp) / 1_000_000).toFixed(2),
    };
  });
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const row: any = payload[0]?.payload ?? {};
  return (
    <div className="rounded-xl border border-border/60 bg-card px-3 py-2 text-xs shadow-soft">
      <p className="mb-1 font-semibold">Day {label}</p>
      <p style={{ color: INCOME_COLOR }}>Income: {row.income}M ₫</p>
      <p style={{ color: EXPENSE_COLOR }}>Expense: {row.expense}M ₫</p>
      <p style={{ color: NET_COLOR }}>Net: {row.net}M ₫</p>
    </div>
  );
}

export function MonthNetIncomeChart({ month }: { month: string }) {
  const s = useFinance();
  const data = buildDaily(s, month);
  const stats = monthStats(s, month);

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Income and Expense — {monthLabel(month)}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums" style={{ color: NET_COLOR }}>{fmtVND(stats.net)}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-accent px-3 py-1.5">
            <p className="text-muted-foreground">Income</p>
            <p className="font-semibold tabular-nums" style={{ color: INCOME_COLOR }}>{fmtVND(stats.income)}</p>
          </div>
          <div className="rounded-lg bg-accent px-3 py-1.5">
            <p className="text-muted-foreground">Expense</p>
            <p className="font-semibold tabular-nums" style={{ color: EXPENSE_COLOR }}>{fmtVND(stats.expense)}</p>
          </div>
        </div>
      </div>
      <div className="mt-4 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
            <XAxis dataKey="d" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="M" />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <ReferenceLine y={0} stroke="oklch(0.91 0.012 250)" strokeDasharray="3 3" />
            <Line type="monotone" dataKey="income" name="Income" stroke={INCOME_COLOR} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="expense" name="Expense" stroke={EXPENSE_COLOR} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function MonthNetOnlyChart({ month }: { month: string }) {
  const s = useFinance();
  const data = buildDaily(s, month);
  const stats = monthStats(s, month);
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Net income — {monthLabel(month)}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums" style={{ color: NET_COLOR }}>{fmtVND(stats.net)}</p>
        </div>
      </div>
      <div className="mt-4 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
            <XAxis dataKey="d" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="M" />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => [`${v}M ₫`, "Net"]} />
            <ReferenceLine y={0} stroke="oklch(0.91 0.012 250)" strokeDasharray="3 3" />
            <Line type="monotone" dataKey="net" name="Net" stroke={NET_COLOR} strokeWidth={3} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
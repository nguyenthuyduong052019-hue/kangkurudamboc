import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";
import { useFinance, fmtVND, monthBounds, monthLabel, monthStats, activeMonthKeys } from "@/lib/finance-store";

const NET_COLOR = "oklch(0.78 0.16 85)";
const CASH_COLOR = "oklch(0.6 0.15 220)";

function buildMonthlySeries(s: ReturnType<typeof useFinance>, months = 6) {
  const keys = activeMonthKeys(s, months);
  // Cash at end-of-month i = current cash - sum(tx.amount for tx.ts >= endOfMonth(i))
  return keys.map((k) => {
    const { end } = monthBounds(k);
    const later = s.transactions.filter((t) => t.ts >= end).reduce((a, t) => a + t.amount, 0);
    const cashEnd = s.cash - later;
    const ms = monthStats(s, k);
    const [y, m] = k.split("-").map(Number);
    const label = new Date(y, (m || 1) - 1, 1).toLocaleDateString("en-US", { month: "short" });
    return {
      key: k,
      label,
      net: +(ms.net / 1_000_000).toFixed(2),
      cash: +(cashEnd / 1_000_000).toFixed(2),
      income: ms.income,
      expense: ms.expense,
      netRaw: ms.net,
      cashRaw: cashEnd,
    };
  });
}

export function NetIncomeTrendChart() {
  const s = useFinance();
  const data = buildMonthlySeries(s, 6);
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <p className="text-xs font-medium text-muted-foreground">Net income trend</p>
      <p className="mt-1 text-sm font-semibold">Last 6 months</p>
      <div className="mt-3 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="M" />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => [`${v}M ₫`, "Net"]} />
            <ReferenceLine y={0} stroke="oklch(0.91 0.012 250)" strokeDasharray="3 3" />
            <Line type="monotone" dataKey="net" stroke={NET_COLOR} strokeWidth={3} dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function CashAvailableTrendChart() {
  const s = useFinance();
  const data = buildMonthlySeries(s, 6);
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <p className="text-xs font-medium text-muted-foreground">Cash available trend</p>
      <p className="mt-1 text-sm font-semibold">End-of-month balance</p>
      <div className="mt-3 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit="M" />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => [`${v}M ₫`, "Cash"]} />
            <Line type="monotone" dataKey="cash" stroke={CASH_COLOR} strokeWidth={3} dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function MonthlyFiguresTable() {
  const s = useFinance();
  const data = buildMonthlySeries(s, 6);
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft overflow-x-auto">
      <p className="text-xs font-medium text-muted-foreground">Monthly figures</p>
      <p className="mt-1 text-sm font-semibold">Last 6 months</p>
      <table className="mt-3 w-full text-xs">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="py-2 pr-3 font-medium">Month</th>
            <th className="py-2 pr-3 font-medium text-right">Revenue</th>
            <th className="py-2 pr-3 font-medium text-right">Expense</th>
            <th className="py-2 pr-3 font-medium text-right">Net income</th>
            <th className="py-2 font-medium text-right">Cash available</th>
          </tr>
        </thead>
        <tbody>
          {data.map((r) => (
            <tr key={r.key} className="border-t border-border/60">
              <td className="py-2 pr-3 font-medium">{monthLabel(r.key)}</td>
              <td className="py-2 pr-3 text-right tabular-nums text-success">{fmtVND(r.income)}</td>
              <td className="py-2 pr-3 text-right tabular-nums text-warning">{fmtVND(r.expense)}</td>
              <td className={`py-2 pr-3 text-right tabular-nums font-semibold ${r.netRaw >= 0 ? "text-success" : "text-warning"}`}>{fmtVND(r.netRaw)}</td>
              <td className="py-2 text-right tabular-nums">{fmtVND(r.cashRaw)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
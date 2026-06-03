import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { useFinance, fmtVND } from "@/lib/finance-store";
import { useUI, t } from "@/lib/ui-store";

export function CashflowChart() {
  const { lang } = useUI();
  const { transactions } = useFinance();
  // last 6 months including current
  const buckets: { key: string; label: string; income: number; expense: number; ts: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString("en-US", { month: "short" }),
      income: 0, expense: 0,
      ts: d.getTime(),
    });
  }
  for (const t of transactions) {
    const d = new Date(t.ts);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const b = buckets.find((x) => x.key === key);
    if (!b) continue;
    if (t.amount > 0) b.income += t.amount;
    else if (t.category !== "Investment") b.expense += Math.abs(t.amount);
  }
  const data = buckets
    .filter((b) => b.income > 0 || b.expense > 0)
    .map((b) => ({ m: b.label, income: +(b.income / 1_000_000).toFixed(2), expense: +(b.expense / 1_000_000).toFixed(2) }));

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{t("cashflow", lang)}</p>
          <p className="mt-1 text-lg font-semibold">{t("incomeVsExpense6", lang)}</p>
        </div>
      </div>
      <div className="mt-3 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
            <XAxis dataKey="m" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} unit="M" />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => `${v}M ₫`} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="income"  name={t("income", lang)}  fill="oklch(0.55 0.12 175)" radius={[6, 6, 0, 0]} />
            <Bar dataKey="expense" name={t("expense", lang)} fill="oklch(0.78 0.15 75)"  radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

import { Bar, Line, ComposedChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { useFinance, monthlyBuckets } from "@/lib/finance-store";
import { useUI, t } from "@/lib/ui-store";

export function IncomeExpenseCombo() {
  const { lang } = useUI();
  const { transactions, incomeSources } = useFinance();
  const buckets = monthlyBuckets(transactions, incomeSources, 6);
  const data = buckets.map((b) => ({
    m: b.label,
    income: +(b.income / 1_000_000).toFixed(2),
    expense: +(b.expense / 1_000_000).toFixed(2),
  }));

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div>
        <p className="text-xs font-medium text-muted-foreground">{t("incomeVsExpense", lang)}</p>
        <p className="mt-1 text-lg font-semibold">{t("compareGap", lang)}</p>
      </div>
      <div className="mt-3 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
            <XAxis dataKey="m" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} unit="M" />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => `${v}M ₫`} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="income" name={t("income", lang)} fill="oklch(0.86 0.13 165)" radius={[6, 6, 0, 0]} barSize={28} />
            <Line type="monotone" dataKey="expense" name={t("expense", lang)} stroke="oklch(0.78 0.15 75)" strokeWidth={3} dot={{ r: 4, fill: "oklch(0.78 0.15 75)" }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
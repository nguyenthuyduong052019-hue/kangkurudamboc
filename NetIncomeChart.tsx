import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";
import { useFinance, fmtVND, monthlyBuckets } from "@/lib/finance-store";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { useUI, t } from "@/lib/ui-store";

export function NetIncomeChart() {
  const { lang } = useUI();
  const { transactions, incomeSources } = useFinance();
  const buckets = monthlyBuckets(transactions, incomeSources, 6);
  const data = buckets.map((b, i) => ({
    m: b.label,
    net: +(b.net / 1_000_000).toFixed(2),
    kind: i === buckets.length - 1 ? "now" : "past",
  }));
  const latest = buckets[buckets.length - 1];
  const positive = (latest?.net ?? 0) >= 0;

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{t("netIncome", lang)}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{fmtVND(latest?.net ?? 0)}</p>
          <span className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${positive ? "text-success" : "text-warning"}`}>
            {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {t("netIncomeThisMonth", lang)}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-accent px-3 py-1.5">
            <p className="text-muted-foreground">{t("income", lang)}</p>
            <p className="font-semibold tabular-nums text-success">{fmtVND(latest?.income ?? 0)}</p>
          </div>
          <div className="rounded-lg bg-accent px-3 py-1.5">
            <p className="text-muted-foreground">{t("expense", lang)}</p>
            <p className="font-semibold tabular-nums text-warning">{fmtVND(latest?.expense ?? 0)}</p>
          </div>
        </div>
      </div>
      <div className="mt-4 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
            <XAxis dataKey="m" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} unit="M" />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} formatter={(v: number) => [`${v}M ₫`, "Net"]} />
            <ReferenceLine y={0} stroke="oklch(0.78 0.15 75)" strokeDasharray="3 3" />
            <Line type="monotone" dataKey="net" stroke="oklch(0.55 0.12 175)" strokeWidth={3} dot={{ r: 4, fill: "oklch(0.55 0.12 175)" }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
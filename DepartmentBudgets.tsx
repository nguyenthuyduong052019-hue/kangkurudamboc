import { useMemo, useState } from "react";
import { Building2, Plus, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { finance, fmtVND, formatVNDInput, monthLabel, parseVNDInput, useFinance } from "@/lib/finance-store";

export function DepartmentBudgets({ month }: { month: string }) {
  const { departments, departmentBudgets } = useFinance();
  const [newDept, setNewDept] = useState("");

  const rows = useMemo(() => departments.map((d) => {
    const b = departmentBudgets[`${month}:${d.id}`] ?? { income: 0, expense: 0 };
    return { ...d, income: b.income, expense: b.expense, net: b.income - b.expense };
  }), [departments, departmentBudgets, month]);

  const totals = rows.reduce(
    (acc, r) => ({ income: acc.income + r.income, expense: acc.expense + r.expense, net: acc.net + r.net }),
    { income: 0, expense: 0, net: 0 },
  );

  const incomePie = rows.filter((r) => r.income > 0).map((r) => ({ name: r.name, value: r.income, color: r.color }));
  const expensePie = rows.filter((r) => r.expense > 0).map((r) => ({ name: r.name, value: r.expense, color: r.color }));

  const handleAdd = () => {
    if (!newDept.trim()) return;
    finance.addDepartment(newDept);
    setNewDept("");
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
            <Building2 className="h-4 w-4 text-navy-deep" />
          </span>
          <div className="flex-1">
            <p className="text-xs font-medium text-muted-foreground">Department budgets</p>
            <p className="text-sm font-semibold">{monthLabel(month)}</p>
          </div>
          <div className="flex items-center gap-2">
            <input
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
              placeholder="New department…"
              className="w-44 rounded-xl border border-border/60 bg-background px-3 py-1.5 text-xs outline-none focus:border-foreground/30"
            />
            <button
              onClick={handleAdd}
              className="inline-flex items-center gap-1 rounded-xl bg-navy-gradient px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-soft hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="px-2 py-2 text-left font-medium">Department</th>
                <th className="px-2 py-2 text-right font-medium">Income (₫)</th>
                <th className="px-2 py-2 text-right font-medium">Expense (₫)</th>
                <th className="px-2 py-2 text-right font-medium">Net</th>
                <th className="px-2 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((r) => (
                <DeptRow key={r.id} month={month} dept={r} />
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={5} className="py-6 text-center text-xs text-muted-foreground">No departments yet — add one above.</td></tr>
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="border-t border-border/60 text-xs font-semibold">
                  <td className="px-2 py-2">Total</td>
                  <td className="px-2 py-2 text-right tabular-nums text-success">{fmtVND(totals.income)}</td>
                  <td className="px-2 py-2 text-right tabular-nums text-warning">{fmtVND(totals.expense)}</td>
                  <td className={`px-2 py-2 text-right tabular-nums ${totals.net >= 0 ? "text-success" : "text-warning"}`}>{fmtVND(totals.net)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <BudgetDonut title="Revenue by department" data={incomePie} icon={<TrendingUp className="h-4 w-4 text-navy-deep" />} accent="text-success" total={totals.income} />
        <BudgetDonut title="Expense by department" data={expensePie} icon={<TrendingDown className="h-4 w-4 text-navy-deep" />} accent="text-warning" total={totals.expense} />
      </div>
    </div>
  );
}

function DeptRow({ month, dept }: { month: string; dept: { id: string; name: string; color: string; icon?: string; income: number; expense: number; net: number } }) {
  const [income, setIncome] = useState(dept.income ? formatVNDInput(dept.income) : "");
  const [expense, setExpense] = useState(dept.expense ? formatVNDInput(dept.expense) : "");

  const commit = (kind: "income" | "expense", value: string) => {
    const n = parseVNDInput(value);
    finance.setDepartmentBudget(month, dept.id, { [kind]: n } as never);
  };

  return (
    <tr>
      <td className="px-2 py-2">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: dept.color }} />
          <span className="text-base leading-none">{dept.icon ?? "🏢"}</span>
          <span className="font-medium">{dept.name}</span>
        </div>
      </td>
      <td className="px-2 py-2 text-right">
        <input
          value={income}
          onChange={(e) => setIncome(formatVNDInput(e.target.value))}
          onBlur={(e) => commit("income", e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
          placeholder="0"
          className="w-32 rounded-lg border border-border/60 bg-background px-2 py-1 text-right text-sm tabular-nums outline-none focus:border-success/60"
        />
      </td>
      <td className="px-2 py-2 text-right">
        <input
          value={expense}
          onChange={(e) => setExpense(formatVNDInput(e.target.value))}
          onBlur={(e) => commit("expense", e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
          placeholder="0"
          className="w-32 rounded-lg border border-border/60 bg-background px-2 py-1 text-right text-sm tabular-nums outline-none focus:border-warning/60"
        />
      </td>
      <td className={`px-2 py-2 text-right text-sm font-semibold tabular-nums ${dept.net >= 0 ? "text-success" : "text-warning"}`}>
        {fmtVND(dept.net)}
      </td>
      <td className="px-2 py-2 text-right">
        <button
          onClick={() => { if (confirm(`Remove ${dept.name}?`)) finance.removeDepartment(dept.id); }}
          className="text-muted-foreground hover:text-warning"
          title="Remove department"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </td>
    </tr>
  );
}

function BudgetDonut({ title, data, icon, accent, total }: { title: string; data: { name: string; value: number; color: string }[]; icon: React.ReactNode; accent: string; total: number }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">{icon}</span>
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <p className={`text-sm font-bold tabular-nums ${accent}`}>{fmtVND(total)}</p>
        </div>
      </div>
      <div className="mt-2 h-64">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No data yet.</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>
                {data.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Pie>
              <Tooltip
                contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }}
                itemStyle={{ color: "var(--popover-foreground)" }}
                labelStyle={{ color: "var(--popover-foreground)", fontWeight: 600 }}
                formatter={(v: number, name) => [fmtVND(v), name as string]}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
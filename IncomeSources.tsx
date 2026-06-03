import { useState } from "react";
import { Plus, Trash2, Briefcase, Wallet } from "lucide-react";
import { useFinance, finance, fmtVND, formatVNDInput, parseVNDInput, monthlyIncomeFromSources } from "@/lib/finance-store";
import { useUI, t } from "@/lib/ui-store";

export function IncomeSources() {
  const { lang } = useUI();
  const { incomeSources } = useFinance();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  const total = monthlyIncomeFromSources(incomeSources);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseVNDInput(amount);
    if (!name.trim() || !n) return;
    finance.addIncomeSource(name, n);
    setName(""); setAmount("");
  };

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
          <Briefcase className="h-4 w-4 text-navy-deep" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-medium text-muted-foreground">{t("monthlyIncomeSources", lang)}</p>
          <p className="text-sm font-semibold">{t("monthlyIncomeSub", lang)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t("totalPerMonth", lang)}</p>
          <p className="text-sm font-bold tabular-nums text-success">{fmtVND(total)}</p>
        </div>
      </div>

      <ul className="mt-3 space-y-2">
        {incomeSources.map((s) => (
          <li key={s.id} className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/60 p-2">
            <input
              type="checkbox"
              checked={s.active}
              onChange={(e) => finance.updateIncomeSource(s.id, { active: e.target.checked })}
              className="h-4 w-4 accent-foreground"
            />
            <input
              value={s.name}
              onChange={(e) => finance.updateIncomeSource(s.id, { name: e.target.value })}
              className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none"
            />
            <input
              value={formatVNDInput(s.amount)}
              onChange={(e) => finance.updateIncomeSource(s.id, { amount: parseVNDInput(e.target.value) })}
              inputMode="numeric"
              className="w-32 rounded-md bg-accent px-2 py-1 text-right text-xs tabular-nums outline-none"
            />
            <button onClick={() => finance.removeIncomeSource(s.id)} className="text-muted-foreground hover:text-warning">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
        {incomeSources.length === 0 && (
          <p className="rounded-xl border border-dashed border-border/60 p-3 text-center text-xs text-muted-foreground">
            {t("noIncomeYet", lang)}
          </p>
        )}
      </ul>

      <form onSubmit={submit} className="mt-3 grid w-full grid-cols-[minmax(0,1fr)_minmax(0,7rem)_auto] gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={lang === "vi" ? "VD: Freelance" : "e.g. Freelance"}
          className="min-w-0 rounded-xl border border-border/60 bg-background px-3 py-2 text-sm outline-none focus:border-foreground/30"
        />
        <input
          value={amount}
          onChange={(e) => setAmount(formatVNDInput(e.target.value))}
          inputMode="numeric"
          placeholder={lang === "vi" ? "VND/tháng" : "VND/mo"}
          className="min-w-0 rounded-xl border border-border/60 bg-background px-2 py-2 text-sm tabular-nums outline-none focus:border-foreground/30"
        />
        <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-xl bg-navy-gradient px-3 py-2 text-sm font-semibold text-primary-foreground shadow-soft hover:opacity-90">
          <Plus className="h-4 w-4" />
        </button>
      </form>
      <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
        <Wallet className="h-3 w-3" /> {t("recurringHint", lang)}
      </p>
    </div>
  );
}
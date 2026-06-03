import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { finance, formatVNDInput, parseVNDInput, monthLabel, type Category } from "@/lib/finance-store";

type Kind = "income" | "expense";

const INCOME_CATS = ["Sales revenue", "Service revenue", "Investment return", "Loan", "Other"];
const EXPENSE_CATS: Category[] = ["Payroll", "Rent", "Utilities", "Supplies", "Marketing", "Software", "Travel", "Taxes", "Bills", "Other"];

function toExpenseCategory(label: string): Category {
  return (EXPENSE_CATS as string[]).includes(label) ? (label as Category) : "Other";
}

export function TransactionDialog({
  open,
  onOpenChange,
  kind,
  defaultDate,
  monthKey,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  kind: Kind;
  defaultDate: string;
  /** When set, the dialog locks year/month to this key (YYYY-M) and only lets the user pick a day. */
  monthKey?: string;
}) {
  const presets = kind === "income" ? INCOME_CATS : (EXPENSE_CATS as readonly string[]);
  const [catChoice, setCatChoice] = useState<string>(presets[0]);
  const [customCat, setCustomCat] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");

  useEffect(() => {
    if (open) {
      setCatChoice(presets[0]);
      setCustomCat("");
      setDate(defaultDate);
      setAmount("");
      setDesc("");
    }
  }, [open, defaultDate]); // eslint-disable-line

  const isCustom = catChoice === "__custom__";
  const categoryLabel = (isCustom ? customCat : catChoice).trim();
  const amountValue = parseVNDInput(amount);
  const canSave = !!categoryLabel && amountValue > 0;

  const lock = useMemo(() => {
    if (!monthKey) return null;
    const [y, m] = monthKey.split("-").map(Number);
    const year = y;
    const month = (m || 1) - 1; // 0-based
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return { year, month, daysInMonth, label: monthLabel(monthKey) };
  }, [monthKey]);

  const currentDay = (() => {
    if (!lock) return 1;
    const parts = date.split("-");
    const d = Number(parts[2]) || 1;
    return Math.min(Math.max(d, 1), lock.daysInMonth);
  })();

  const setDay = (day: number) => {
    if (!lock) return;
    const d = Math.min(Math.max(day, 1), lock.daysInMonth);
    const mm = String(lock.month + 1).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    setDate(`${lock.year}-${mm}-${dd}`);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseVNDInput(amount);
    if (!categoryLabel || !n) return;
    let useDate = date;
    if (lock) {
      const mm = String(lock.month + 1).padStart(2, "0");
      const dd = String(currentDay).padStart(2, "0");
      useDate = `${lock.year}-${mm}-${dd}`;
    }
    const ts = new Date(useDate + "T12:00:00").getTime();
    if (kind === "income") {
      finance.addTransactionAt(
        { merchant: categoryLabel, category: "Income", amount: n, note: desc.trim() || undefined },
        ts,
      );
    } else {
      finance.addTransactionAt(
        {
          merchant: categoryLabel,
          category: toExpenseCategory(categoryLabel),
          amount: -Math.abs(n),
          note: desc.trim() || undefined,
        },
        ts,
      );
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{kind === "income" ? "Add income" : "Add expense"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Category</label>
            <select
              value={catChoice}
              onChange={(e) => setCatChoice(e.target.value)}
              className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm outline-none"
            >
              {presets.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              <option value="__custom__">Custom…</option>
            </select>
            {isCustom && (
              <input
                autoFocus
                value={customCat}
                onChange={(e) => setCustomCat(e.target.value)}
                placeholder="Type a category"
                className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm outline-none"
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                {lock ? `Day · ${lock.label}` : "Date"}
              </label>
              {lock ? (
                <input
                  type="number"
                  min={1}
                  max={lock.daysInMonth}
                  value={currentDay}
                  onChange={(e) => setDay(Number(e.target.value))}
                  className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm tabular-nums outline-none"
                />
              ) : (
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm outline-none"
                />
              )}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Amount (VND)</label>
              <input
                value={amount}
                onChange={(e) => setAmount(formatVNDInput(e.target.value))}
                inputMode="numeric"
                placeholder="0"
                className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm tabular-nums outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={2}
              placeholder="Optional note"
              className="w-full resize-none rounded-xl border border-border/60 bg-background px-3 py-2 text-sm outline-none"
            />
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border border-border/60 bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className={`rounded-xl px-4 py-2 text-sm font-semibold shadow-soft transition ${
                canSave
                  ? "bg-navy-gradient text-primary-foreground hover:opacity-90"
                  : "cursor-not-allowed bg-muted text-muted-foreground"
              }`}
            >
              Save
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
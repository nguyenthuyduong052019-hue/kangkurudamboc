import { useMemo } from "react";
import { Target as TargetIcon, RotateCcw } from "lucide-react";
import { useFinance, finance, type AllocationKey } from "@/lib/finance-store";

const META: Record<AllocationKey, { label: string; emoji: string; color: string }> = {
  stocks:  { label: "Stocks",   emoji: "📈", color: "oklch(0.55 0.12 175)" },
  savings: { label: "Savings",  emoji: "🐖", color: "oklch(0.86 0.13 165)" },
  cash:    { label: "Cash",     emoji: "💵", color: "oklch(0.7 0.05 250)"  },
  gold:    { label: "Gold",     emoji: "🥇", color: "oklch(0.82 0.16 85)"  },
  usd:     { label: "USD",      emoji: "💲", color: "oklch(0.6 0.13 145)"  },
  other:   { label: "Other",    emoji: "✨", color: "oklch(0.7 0.05 295)"  },
};
const DEFAULTS = { stocks: 50, savings: 10, cash: 10, gold: 10, usd: 10, other: 10 };

/** Compact target-allocation card. Targets only, no projections. */
export function AllocationPlanner() {
  const { allocation } = useFinance();
  const total = useMemo(
    () => (Object.keys(allocation) as AllocationKey[]).reduce((s, k) => s + (allocation[k] || 0), 0),
    [allocation],
  );
  const valid = Math.abs(total - 100) < 0.01;
  const update = (k: AllocationKey, v: number) => {
    finance.setAllocation({ ...allocation, [k]: Math.max(0, Math.min(100, v)) });
  };

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-soft">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-mint-gradient">
          <TargetIcon className="h-3.5 w-3.5 text-navy-deep" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-medium text-muted-foreground">Target Allocation %</p>
          <p className="text-xs font-semibold truncate">Planned goals per asset class</p>
        </div>
        <button
          onClick={() => finance.setAllocation(DEFAULTS)}
          className="inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground"
          title="Reset"
        ><RotateCcw className="h-3 w-3" /></button>
      </div>

      <div className="mt-3 space-y-1.5">
        {(Object.keys(META) as AllocationKey[]).map((k) => {
          const pct = allocation[k] || 0;
          return (
            <div key={k} className="flex items-center gap-2">
              <span className="text-sm leading-none w-5">{META[k].emoji}</span>
              <span className="flex-1 text-xs font-medium truncate">{META[k].label}</span>
              <input
                type="number" min={0} max={100} step={1} value={pct}
                onChange={(e) => update(k, parseFloat(e.target.value) || 0)}
                className="w-14 rounded-md bg-accent px-1.5 py-1 text-right text-xs tabular-nums outline-none"
              />
              <span className="text-[10px] text-muted-foreground w-3">%</span>
            </div>
          );
        })}
      </div>

      <div className={`mt-3 rounded-md px-2 py-1 text-center text-[10px] font-semibold ${valid ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}`}>
        Total: {total}% {valid ? "✓" : "(must = 100%)"}
      </div>
    </div>
  );
}
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { ArrowUpRight, Coffee, Plane, Sparkles } from "lucide-react";

const data = [
  { m: "Jan", v: 42 },
  { m: "Feb", v: 48 },
  { m: "Mar", v: 46 },
  { m: "Apr", v: 55 },
  { m: "May", v: 61 },
  { m: "Jun", v: 70 },
  { m: "Jul", v: 78 },
  { m: "Aug", v: 86 },
  { m: "Sep", v: 95 },
  { m: "Oct", v: 108 },
];

export function DashboardPreview() {
  return (
    <div className="relative">
      {/* Floating mini cards */}
      <div className="absolute -left-6 top-10 z-10 hidden animate-float rounded-2xl glass p-3 shadow-card sm:block">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient">
            <Coffee className="h-4 w-4 text-navy-deep" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Coffee with friends</p>
            <p className="text-sm font-semibold">−45,000 ₫</p>
          </div>
        </div>
      </div>

      <div className="absolute -right-4 top-32 z-10 hidden animate-float-delay rounded-2xl glass p-3 shadow-card sm:block">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-gradient">
            <Sparkles className="h-4 w-4 text-mint" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">AI Coach</p>
            <p className="text-sm font-semibold">12-day streak 🔥</p>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-6 left-10 z-10 hidden animate-float rounded-2xl glass p-3 shadow-card sm:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent">
            <Plane className="h-4 w-4 text-foreground" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Goal · Da Lat trip</p>
            <p className="text-sm font-semibold">68% complete</p>
          </div>
        </div>
      </div>

      {/* Main dashboard card */}
      <div className="relative rounded-3xl border border-border/60 bg-card p-5 shadow-card sm:p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Net worth</p>
            <h3 className="mt-1 text-3xl font-bold tracking-tight">108,420,000 ₫</h3>
            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-mint/30 px-2 py-0.5 text-xs font-medium text-navy-deep">
              <ArrowUpRight className="h-3 w-3" /> +12.4% this month
            </div>
          </div>
          <div className="flex gap-1.5">
            {["1W", "1M", "3M", "1Y", "All"].map((t, i) => (
              <span
                key={t}
                className={`rounded-md px-2 py-1 text-xs ${i === 3 ? "bg-foreground text-background" : "text-muted-foreground"}`}
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="oklch(0.86 0.13 165)" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="oklch(0.86 0.13 165)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 6" stroke="oklch(0.91 0.012 250)" vertical={false} />
              <XAxis dataKey="m" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} />
              <YAxis hide />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid oklch(0.91 0.012 250)",
                  fontSize: 12,
                }}
                formatter={(v: number) => [`${v}M ₫`, "Net worth"]}
              />
              <Area
                type="monotone"
                dataKey="v"
                stroke="oklch(0.55 0.12 175)"
                strokeWidth={2.5}
                fill="url(#netGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <MiniStat label="Income" value="32.5M" trend="+8%" />
          <MiniStat label="Expense" value="18.9M" trend="−3%" positive={false} />
          <MiniStat label="Saved" value="13.6M" trend="+22%" />
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, trend, positive = true }: { label: string; value: string; trend: string; positive?: boolean }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-background/60 p-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-base font-semibold">{value} ₫</p>
      <p className={`text-[11px] font-medium ${positive ? "text-success" : "text-warning"}`}>{trend}</p>
    </div>
  );
}
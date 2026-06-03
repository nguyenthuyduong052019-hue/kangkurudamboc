import { Line, LineChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { useMemo, useState } from "react";

function generate(initial: number, monthly: number, years: number, ratePct: number) {
  const out: { y: string; value: number }[] = [];
  let v = initial;
  const r = ratePct / 100 / 12;
  for (let m = 0; m <= years * 12; m++) {
    if (m > 0) v = v * (1 + r) + monthly;
    if (m % 6 === 0) out.push({ y: `${(m / 12).toFixed(1)}y`, value: Math.round(v) });
  }
  return out;
}

export function WhatIfChart() {
  const [initial, setInitial] = useState(5);
  const [monthly, setMonthly] = useState(2);
  const [years, setYears] = useState(5);
  const data = useMemo(() => generate(initial * 1_000_000, monthly * 1_000_000, years, 14), [initial, monthly, years]);
  const final = data[data.length - 1].value;
  const invested = initial * 1_000_000 + monthly * 1_000_000 * years * 12;
  const gain = final - invested;

  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <div className="grid gap-10 rounded-3xl border border-border/60 bg-card p-6 shadow-card lg:grid-cols-5 lg:p-10">
        <div className="lg:col-span-2">
          <p className="text-sm font-medium text-mint">Growth simulator</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">
            If you reinvest profits steadily — how much will your business grow?
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Simulation based on long-term market data. For business planning purposes only.
          </p>

          <div className="mt-6 space-y-5">
            <Slider label="Initial capital" value={initial} setValue={setInitial} min={0} max={50} unit="M ₫" />
            <Slider label="Monthly reinvestment" value={monthly} setValue={setMonthly} min={0} max={20} unit="M ₫" />
            <Slider label="Years" value={years} setValue={setYears} min={1} max={20} unit="yrs" />
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <Stat label="Invested" value={fmt(invested)} />
            <Stat label="Gains" value={fmt(gain)} accent />
            <Stat label="Total" value={fmt(final)} bold />
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="h-72 rounded-2xl bg-background/60 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <XAxis dataKey="y" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "oklch(0.5 0.03 250)" }} />
                <YAxis hide />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.91 0.012 250)", fontSize: 12 }}
                  formatter={(v: number) => [fmt(v), "Value"]}
                />
                <Line type="monotone" dataKey="value" stroke="oklch(0.55 0.12 175)" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}

function Slider({
  label, value, setValue, min, max, unit,
}: { label: string; value: number; setValue: (v: number) => void; min: number; max: number; unit: string }) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{value} {unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className="mt-2 w-full accent-[oklch(0.55_0.12_175)]"
      />
    </div>
  );
}

function Stat({ label, value, accent, bold }: { label: string; value: string; accent?: boolean; bold?: boolean }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-background/60 p-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={`mt-0.5 ${bold ? "text-lg" : "text-base"} font-semibold ${accent ? "text-success" : ""}`}>{value}</p>
    </div>
  );
}

function fmt(n: number) {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B ₫`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M ₫`;
  return `${n.toLocaleString("vi-VN")} ₫`;
}
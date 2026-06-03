import { Wallet, Target, LineChart, Sparkles, Users, ShieldCheck } from "lucide-react";

const features = [
  {
    icon: Wallet,
    title: "Smart expense management",
    desc: "Record business expenses with AI auto-categorization. As easy as messaging your accountant.",
  },
  {
    icon: Target,
    title: "Revenue goals",
    desc: "Set monthly and quarterly revenue targets. Track progress with dashboards and milestone alerts.",
  },
  {
    icon: LineChart,
    title: "Investment planning",
    desc: "Plan your company's cash allocation with market insights — minimize risk, maximize returns.",
  },
  {
    icon: Sparkles,
    title: "AI Financial Analyst",
    desc: "Analyzes cash flow, flags cost anomalies, and suggests optimizations — like a CFO in your pocket.",
  },
  {
    icon: Users,
    title: "Team collaboration",
    desc: "Multi-user access with role-based permissions. Your team stays aligned on company finances.",
  },
  {
    icon: ShieldCheck,
    title: "Secure & compliant",
    desc: "Bank-grade encryption. Role-based access control. Your company data stays protected.",
  },
];

export function Features() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <div className="max-w-2xl">
        <p className="text-sm font-medium text-mint">Everything you need</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Business finance, simple and powerful.
        </h2>
        <p className="mt-3 text-muted-foreground">
          Every feature is designed to give clarity and control — built for business owners.
        </p>
      </div>

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <div
            key={f.title}
            className="group rounded-2xl border border-border/60 bg-card p-5 shadow-soft transition-all hover:-translate-y-1 hover:shadow-card"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint-gradient transition-transform group-hover:scale-110">
              <f.icon className="h-5 w-5 text-navy-deep" />
            </div>
            <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
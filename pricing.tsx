import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Check, Sparkles, Crown, Zap } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — finly" },
      { name: "description", content: "Free forever for core features. Pro unlocks unlimited AI Coach and advanced reports." },
    ],
  }),
  component: PricingPage,
});

type Plan = {
  id: "free" | "pro" | "lifetime";
  name: string;
  tagline: string;
  monthly: number;
  yearly: number;
  icon: typeof Sparkles;
  highlight?: boolean;
  features: string[];
};

const PLANS: Plan[] = [
  {
    id: "free", name: "Starter", tagline: "Track business finances effortlessly",
    monthly: 0, yearly: 0, icon: Sparkles,
    features: ["Unlimited expense tracking", "Up to 3 revenue targets", "Basic AI Analyst (10 queries / day)", "Growth simulator (₫100M virtual)", "Team activity logs"],
  },
  {
    id: "pro", name: "Pro", tagline: "Most popular — for growing businesses",
    monthly: 49_000, yearly: 490_000, icon: Zap, highlight: true,
    features: ["Everything in Starter", "Unlimited AI Analyst", "Unlimited revenue targets", "Advanced reports & exports", "Real-time market alerts", "Priority support"],
  },
  {
    id: "lifetime", name: "Lifetime", tagline: "One payment, forever",
    monthly: 0, yearly: 1_990_000, icon: Crown,
    features: ["Everything in Pro", "Pay once, use forever", "All future Pro features", "Founding-business badge"],
  },
];

function fmt(n: number) { return new Intl.NumberFormat("vi-VN").format(n); }

function PricingPage() {
  const [yearly, setYearly] = useState(true);
  return (
    <div className="min-h-screen">
      <Header />
      <section className="bg-hero">
        <div className="mx-auto max-w-6xl px-6 py-16 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft">
            <Sparkles className="h-3.5 w-3.5 text-mint" /> Pricing
          </span>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">Simple pricing for every business.</h1>
          <p className="mt-4 text-muted-foreground">Free forever for core features. Upgrade when you're ready for advanced analytics.</p>

          <div className="mt-8 inline-flex rounded-full border border-border/60 bg-card p-1 text-xs font-semibold">
            <button onClick={() => setYearly(false)} className={`rounded-full px-4 py-1.5 ${!yearly ? "bg-foreground text-background" : "text-muted-foreground"}`}>Monthly</button>
            <button onClick={() => setYearly(true)} className={`rounded-full px-4 py-1.5 ${yearly ? "bg-foreground text-background" : "text-muted-foreground"}`}>Yearly · save 17%</button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid gap-5 md:grid-cols-3">
          {PLANS.map((p) => {
            const price = p.id === "lifetime" ? p.yearly : yearly ? p.yearly : p.monthly;
            const cadence = p.id === "lifetime" ? "one-time" : yearly ? "/year" : "/month";
            return (
              <div key={p.id} className={`relative flex flex-col rounded-3xl border p-6 shadow-soft ${p.highlight ? "border-mint/60 bg-card ring-2 ring-mint/40" : "border-border/60 bg-card"}`}>
                {p.highlight && <span className="absolute -top-3 left-6 rounded-full bg-mint-gradient px-2.5 py-0.5 text-[10px] font-bold text-navy-deep">MOST POPULAR</span>}
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-gradient"><p.icon className="h-4 w-4 text-navy-deep" /></span>
                  <div>
                    <p className="text-base font-semibold">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.tagline}</p>
                  </div>
                </div>
                <div className="mt-5">
                  <span className="text-3xl font-bold tracking-tight">{price === 0 ? "Free" : `₫${fmt(price)}`}</span>
                  {price !== 0 && <span className="ml-1 text-xs text-muted-foreground">{cadence}</span>}
                </div>
                <ul className="mt-5 flex-1 space-y-2 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-mint" /> <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/signup" className={`mt-6 inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold ${p.highlight ? "bg-navy-gradient text-primary-foreground" : "border border-border/60 hover:bg-accent"}`}>
                  {p.id === "free" ? "Get started" : p.id === "lifetime" ? "Buy lifetime" : "Start 14-day trial"}
                </Link>
              </div>
            );
          })}
        </div>

        <div className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">Frequently asked</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {[
              ["Can I really use it for free?", "Yes — all core tracking, simulator, and basic AI features are free forever. No card required."],
              ["What happens after the trial?", "You drop back to the Starter plan automatically. We never auto-charge a card."],
              ["Is my data safe?", "All data lives in your browser in this demo. In the cloud version, it's encrypted at rest and never sold."],
              ["Do you support refunds?", "Yes — within 14 days of any paid purchase, no questions asked."],
            ].map(([q, a]) => (
              <div key={q} className="rounded-2xl border border-border/60 bg-card p-5 shadow-soft">
                <p className="text-sm font-semibold">{q}</p>
                <p className="mt-1.5 text-sm text-muted-foreground">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Brain, RefreshCw, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/quiz")({
  head: () => ({
    meta: [
      { title: "Risk Personality Quiz — finly" },
      { name: "description", content: "Discover your investor personality: Guardian, Builder, Strategist, or Explorer." },
    ],
  }),
  component: QuizPage,
});

type Type = "guardian" | "builder" | "strategist" | "explorer";

const QUESTIONS: { q: string; options: { label: string; type: Type }[] }[] = [
  {
    q: "Your portfolio drops 20% in a month. You…",
    options: [
      { label: "Sell everything to stop the bleeding", type: "guardian" },
      { label: "Hold and stick to my plan", type: "builder" },
      { label: "Re-analyze my thesis, rebalance", type: "strategist" },
      { label: "Buy the dip — opportunity!", type: "explorer" },
    ],
  },
  {
    q: "What's your dream return per year?",
    options: [
      { label: "5–8% — beat inflation safely", type: "guardian" },
      { label: "10–15% — steady compounding", type: "builder" },
      { label: "15–25% — calculated outperformance", type: "strategist" },
      { label: "30%+ — I'm chasing 10x", type: "explorer" },
    ],
  },
  {
    q: "How do you research a stock?",
    options: [
      { label: "I'd rather pick an index fund", type: "guardian" },
      { label: "Read annual reports & dividends", type: "builder" },
      { label: "Build a DCF model & compare peers", type: "strategist" },
      { label: "Ride the trend & community signals", type: "explorer" },
    ],
  },
  {
    q: "Your ideal investing horizon?",
    options: [
      { label: "Whatever protects my capital", type: "guardian" },
      { label: "10+ years, the longer the better", type: "builder" },
      { label: "3–5 years per thesis", type: "strategist" },
      { label: "Weeks to months — I move fast", type: "explorer" },
    ],
  },
  {
    q: "An asset you'd never touch?",
    options: [
      { label: "Crypto, forever", type: "guardian" },
      { label: "Penny stocks", type: "builder" },
      { label: "Anything I can't model", type: "strategist" },
      { label: "Honestly, I'd try anything once", type: "explorer" },
    ],
  },
];

const PROFILES: Record<Type, { title: string; emoji: string; desc: string; tips: string[] }> = {
  guardian: { title: "The Guardian", emoji: "🛡️", desc: "Capital preservation first. You sleep well at night and let compounding do the work.",
    tips: ["60% bonds / 30% blue-chips / 10% cash", "Automate monthly contributions", "Avoid leveraged products"] },
  builder:  { title: "The Builder", emoji: "🏗️", desc: "Patient and consistent. You build wealth brick by brick over decades.",
    tips: ["Index funds + dividend stocks", "Reinvest dividends automatically", "Rebalance once per year"] },
  strategist: { title: "The Strategist", emoji: "🧠", desc: "Analytical and disciplined. Every position has a thesis and an exit plan.",
    tips: ["Concentrated 8–15 stock portfolio", "Track thesis updates quarterly", "Set both stop-loss and target prices"] },
  explorer: { title: "The Explorer", emoji: "🚀", desc: "High-conviction, high-energy. You hunt asymmetric upside — and accept the volatility.",
    tips: ["Cap risk capital at 20% of net worth", "Size positions, never go all-in", "Journal every trade"] },
};

function QuizPage() {
  const [answers, setAnswers] = useState<Type[]>([]);
  const [step, setStep] = useState(0);
  const done = step >= QUESTIONS.length;

  const result: Type | null = done
    ? (Object.entries(answers.reduce<Record<string, number>>((acc, t) => { acc[t] = (acc[t] || 0) + 1; return acc; }, {}))
        .sort((a, b) => b[1] - a[1])[0]?.[0] as Type) ?? "builder"
    : null;

  const choose = (t: Type) => { setAnswers((a) => [...a, t]); setStep((s) => s + 1); };
  const reset = () => { setAnswers([]); setStep(0); };

  return (
    <div className="min-h-screen">
      <Header />
      <section className="mx-auto max-w-2xl px-6 py-16">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft">
            <Brain className="h-3.5 w-3.5 text-mint" /> Risk personality quiz · 5 questions
          </span>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight">What kind of investor are you?</h1>
          <p className="mt-3 text-muted-foreground">Quick 60-second quiz. No accounts. No data leaves this page.</p>
        </div>

        {!done ? (
          <div className="mt-10 rounded-3xl border border-border/60 bg-card p-6 shadow-card">
            <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-accent">
              <div className="h-full rounded-full bg-mint-gradient transition-all" style={{ width: `${(step / QUESTIONS.length) * 100}%` }} />
            </div>
            <p className="text-xs font-semibold text-muted-foreground">Question {step + 1} of {QUESTIONS.length}</p>
            <h2 className="mt-2 text-xl font-semibold">{QUESTIONS[step].q}</h2>
            <div className="mt-5 space-y-2">
              {QUESTIONS[step].options.map((o) => (
                <button key={o.label} onClick={() => choose(o.type)}
                  className="flex w-full items-center justify-between rounded-xl border border-border/60 bg-background px-4 py-3 text-left text-sm hover:border-foreground/30 hover:bg-accent">
                  <span>{o.label}</span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-10 rounded-3xl border border-border/60 bg-card p-8 shadow-card text-center">
            <div className="text-6xl">{PROFILES[result!].emoji}</div>
            <h2 className="mt-3 text-2xl font-bold">{PROFILES[result!].title}</h2>
            <p className="mt-2 text-muted-foreground">{PROFILES[result!].desc}</p>
            <ul className="mx-auto mt-5 max-w-sm space-y-1.5 text-left text-sm">
              {PROFILES[result!].tips.map((tp) => (
                <li key={tp} className="rounded-lg bg-accent px-3 py-2">→ {tp}</li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button onClick={reset} className="inline-flex items-center gap-1.5 rounded-xl border border-border/60 px-4 py-2 text-sm hover:bg-accent">
                <RefreshCw className="h-4 w-4" /> Retake
              </button>
              <Link to="/simulator" className="inline-flex items-center gap-1.5 rounded-xl bg-navy-gradient px-4 py-2 text-sm font-semibold text-primary-foreground">
                Try the simulator <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </section>
      <Footer />
    </div>
  );
}
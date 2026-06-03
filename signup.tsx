import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Logo } from "@/components/site/Logo";
import { ui } from "@/lib/ui-store";
import { Sparkles, Check } from "lucide-react";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create your account — finly" },
      { name: "description", content: "Sign up free in seconds. Track money, set goals, and practice investing." },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [agree, setAgree] = useState(true);
  const [err, setErr] = useState("");

  const valid = name.trim().length >= 2 && /^\S+@\S+\.\S+$/.test(email) && pw.length >= 6 && agree;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) { setErr("Please fill all fields (password ≥ 6 chars) and accept the terms."); return; }
    ui.signIn(name);
    nav({ to: "/dashboard" });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-hero px-4 py-10">
      <div className="grid w-full max-w-4xl gap-6 lg:grid-cols-2">
        {/* Left: pitch */}
        <div className="hidden flex-col justify-between rounded-3xl bg-navy-gradient p-8 text-primary-foreground shadow-card lg:flex">
          <Logo />
          <div>
          <h2 className="text-3xl font-semibold tracking-tight">Start free in 30 seconds.</h2>
          <p className="mt-3 text-primary-foreground/80">No credit card. Demo data ready to explore.</p>
          <ul className="mt-6 space-y-2 text-sm">
            {["Smart expense management", "₫100M virtual growth simulator", "AI Analyst + team logs", "Multi-user, mobile-ready"].map((f) => (
              <li key={f} className="flex items-center gap-2"><Check className="h-4 w-4 text-mint" /> {f}</li>
            ))}
          </ul>
          </div>
          <p className="text-xs text-primary-foreground/60">Made for Vietnam 🇻🇳 · Educational simulator only</p>
        </div>

        {/* Right: form */}
        <div className="rounded-3xl border border-border/60 bg-card p-8 shadow-card text-foreground">
          <div className="flex items-center justify-between lg:hidden">
            <Logo />
            <span className="inline-flex items-center gap-1 rounded-full bg-mint/10 px-2 py-1 text-[10px] font-semibold text-mint">
              <Sparkles className="h-3 w-3" /> Free
            </span>
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">Create your business account</h1>
          <p className="mt-1 text-sm text-muted-foreground">Already have one? <Link to="/login" className="font-semibold text-foreground underline-offset-2 hover:underline">Sign in</Link>.</p>

          <div className="mt-6 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { ui.signIn(name || "Google user"); nav({ to: "/dashboard" }); }}
              className="rounded-xl border border-border/60 bg-background px-3 py-2 text-sm text-foreground hover:bg-accent hover:text-accent-foreground">Continue with Google</button>
            <button type="button" onClick={() => { ui.signIn(name || "Apple user"); nav({ to: "/dashboard" }); }}
              className="rounded-xl border border-border/60 bg-background px-3 py-2 text-sm text-foreground hover:bg-accent hover:text-accent-foreground">Continue with Apple</button>
          </div>
          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wide text-muted-foreground">
            <span className="h-px flex-1 bg-border/60" /> or with email <span className="h-px flex-1 bg-border/60" />
          </div>

          <form onSubmit={submit} className="space-y-3">
            <label className="block">
              <span className="text-xs font-medium text-foreground/80">Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name"
                className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground/60" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground/80">Email</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground/60" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground/80">Password</span>
              <input value={pw} onChange={(e) => setPw(e.target.value)} type="password" placeholder="At least 6 characters"
                className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground/60" />
            </label>
            <label className="flex items-start gap-2 text-xs text-foreground/80">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" />
              I agree to the Terms and Privacy policy.
            </label>
            {err && <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning">{err}</p>}
            <button
              type="submit"
              disabled={!valid}
              className={
                "w-full rounded-xl py-2.5 text-sm font-semibold text-primary-foreground transition-all duration-300 " +
                (valid
                  ? "bg-navy-gradient shadow-[0_0_24px_-4px_hsl(var(--primary)/0.6)] ring-2 ring-primary/40 hover:opacity-95 hover:scale-[1.01]"
                  : "bg-muted text-muted-foreground cursor-not-allowed opacity-60")
              }
            >
              Create account
            </button>
            <p className="text-center text-[11px] text-muted-foreground">Demo build — your data stays in this browser.</p>
          </form>
        </div>
      </div>
    </div>
  );
}
const items = [
  { name: "Ms. Linh", role: "CFO · Hanoi", quote: "For the first time I can see exactly where every đồng goes. The AI Analyst spots anomalies instantly — never judgmental." },
  { name: "Mr. Minh", role: "Founder · HCMC", quote: "The planning tools helped us feel confident before deploying real capital. We learned a ton from the simulator." },
  { name: "Ms. An", role: "Accountant · Da Nang", quote: "Monthly reports became effortless. Our team finally has a clear picture of company cash flow." },
];

export function Testimonials() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
        Trusted by businesses across Vietnam.
      </h2>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {items.map((t) => (
          <figure key={t.name} className="rounded-2xl border border-border/60 bg-card p-6 shadow-soft">
            <blockquote className="text-sm leading-relaxed text-foreground/90">"{t.quote}"</blockquote>
            <figcaption className="mt-4 flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mint-gradient text-sm font-bold text-navy-deep">
                {t.name[0]}
              </span>
              <div>
                <p className="text-sm font-semibold">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.role}</p>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
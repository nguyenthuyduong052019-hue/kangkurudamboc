import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const faqs = [
  { q: "Is finly free for businesses?", a: "Yes. You can use all core features for free. Pro unlocks advanced reports and unlimited AI Analyst." },
  { q: "Is our company data safe?", a: "finly never connects to your real bank account unless you opt in. All data is encrypted end-to-end with role-based access." },
  { q: "Does the planning tool use real market data?", a: "Yes. We use real historical Vietnamese stock data for simulations — your real capital is never at risk." },
  { q: "How does the AI Analyst work?", a: "It analyzes your company cash flow, expenses and goals to give clear, actionable business insights." },
  { q: "Can our team use it on mobile?", a: "Of course. finly is mobile-first and works smoothly on every device for every team member." },
];

export function FAQ() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-20">
      <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">Frequently asked questions</h2>
      <Accordion type="single" collapsible className="mt-8 rounded-2xl border border-border/60 bg-card px-2 shadow-soft">
        {faqs.map((f, i) => (
          <AccordionItem key={i} value={`f${i}`} className="border-border/60 last:border-0">
            <AccordionTrigger className="px-4 text-left text-base font-medium hover:no-underline">{f.q}</AccordionTrigger>
            <AccordionContent className="px-4 text-sm text-muted-foreground">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
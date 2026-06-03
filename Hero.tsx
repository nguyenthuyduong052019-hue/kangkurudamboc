import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import { DashboardPreview } from "./DashboardPreview";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-hero">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 pb-20 pt-12 lg:grid-cols-2 lg:items-center lg:pt-20">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft">
            <Sparkles className="h-3.5 w-3.5 text-mint" />
            AI Financial Assistant · for businesses in Vietnam
          </span>
          <h1 className="mt-5 text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Understand your business finances in{" "}
            <span className="text-gradient-mint">minutes</span>.
          </h1>
          <p className="mt-5 max-w-lg text-base text-muted-foreground sm:text-lg">
            Track revenue, control expenses, and plan investments. A calm, intelligent finance platform built for growing businesses.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-navy-gradient text-primary-foreground shadow-soft hover:opacity-90">
              <Link to="/signup">
                Start free <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-foreground/15 bg-card hover:bg-accent">
              <Link to="/simulator">Try growth simulator</Link>
            </Button>
          </div>

          <div className="mt-8 flex items-center gap-6 text-sm text-muted-foreground">
            <div className="flex -space-x-2">
              {["#0F172A", "#6EE7B7", "#94a3b8", "#1e293b"].map((c, i) => (
                <span key={i} className="inline-block h-7 w-7 rounded-full border-2 border-background" style={{ background: c }} />
              ))}
            </div>
            <span>
              <span className="font-semibold text-foreground">Trusted</span> by businesses across Vietnam
            </span>
          </div>
        </div>

        <div className="relative animate-fade-up [animation-delay:120ms]">
          {/* Background blobs */}
          <div className="pointer-events-none absolute -inset-10 -z-10">
            <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-mint/30 blur-3xl" />
            <div className="absolute bottom-0 left-10 h-72 w-72 rounded-full bg-accent/60 blur-3xl" />
          </div>
          <DashboardPreview />
        </div>
      </div>
    </section>
  );
}
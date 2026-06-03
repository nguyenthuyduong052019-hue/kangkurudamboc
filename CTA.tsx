import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export function CTA() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <div className="relative overflow-hidden rounded-3xl bg-navy-gradient p-10 text-primary-foreground shadow-card sm:p-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-mint/30 blur-3xl" />
        <div className="relative max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Start managing your business finances today.
          </h2>
          <p className="mt-3 text-primary-foreground/80">
            Free forever for core features. No card required. Set up in minutes.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-mint-gradient text-navy-deep hover:opacity-90">
              <Link to="/signup">
                Create a free business account <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
              <Link to="/simulator">Try the growth simulator</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
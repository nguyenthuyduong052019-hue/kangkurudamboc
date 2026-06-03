import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { Header } from "./Header";
import { Footer } from "./Footer";

export function ComingSoon({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="min-h-screen">
      <Header />
      <section className="bg-hero">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-6 py-28 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft">
            <Sparkles className="h-3.5 w-3.5 text-mint" /> Coming soon
          </span>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-xl text-muted-foreground">{desc}</p>
          <div className="mt-7 flex gap-3">
            <Button asChild size="lg" className="bg-navy-gradient text-primary-foreground">
              <Link to="/signup">Get early access</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/">Back home</Link>
            </Button>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
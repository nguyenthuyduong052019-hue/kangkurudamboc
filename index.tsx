import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Hero } from "@/components/site/Hero";
import { Features } from "@/components/site/Features";
import { WhatIfChart } from "@/components/site/WhatIfChart";
import { SuggestedPortfolio } from "@/components/site/SuggestedPortfolio";
import { Testimonials } from "@/components/site/Testimonials";
import { FAQ } from "@/components/site/FAQ";
import { CTA } from "@/components/site/CTA";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "finly — Business finance, simplified" },
      { name: "description", content: "AI-powered business finance platform for companies in Vietnam." },
      { property: "og:title", content: "finly — Business finance for Vietnam" },
      { property: "og:description", content: "Track revenue, control expenses, and plan growth with confidence." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <Hero />
        <Features />
        <SuggestedPortfolio />
        <WhatIfChart />
        <Testimonials />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}

import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroCarousel } from "@/components/landing/HeroCarousel";
import { IntroReveal } from "@/components/landing/IntroReveal";
import { LandingSections } from "@/components/landing/LandingSections";
import { Analytics } from "@vercel/analytics/next";
import { SiteTracker } from "@/components/analytics/SiteTracker";

export default function HomePage() {
  return (
    <IntroReveal>
      <Navbar />
      <main>
        <HeroCarousel />
        <LandingSections />
      </main>
      <Footer />
      <Analytics />
      <SiteTracker />
    </IntroReveal>
  );
}

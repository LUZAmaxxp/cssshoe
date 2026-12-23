import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroCarousel } from "@/components/landing/HeroCarousel";
import { IntroReveal } from "@/components/landing/IntroReveal";
import { NewArrivals } from "@/components/landing/NewArrivals";
import { TheLook } from "@/components/landing/TheLook";
import { CategoryTriptych } from "@/components/landing/CategoryTriptych";
import { Promise } from "@/components/landing/Promise";
import { Analytics } from "@vercel/analytics/next";

export default function HomePage() {
  return (
    <IntroReveal>
      <Navbar />
      <main>
        <HeroCarousel />

        <NewArrivals />
        <TheLook />
        <CategoryTriptych />
        <Promise />
      </main>
      <Footer />
      <Analytics />
    </IntroReveal>
  );
}

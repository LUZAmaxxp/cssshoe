import { HeroCarousel } from "@/components/landing/HeroCarousel";
import { NewArrivals } from "@/components/landing/NewArrivals";
import { SevenPartsSection } from "@/components/landing/SevenPartsSection";
import { MadeToOrderSection } from "@/components/landing/MadeToOrderSection";
import { CategoryTriptych } from "@/components/landing/CategoryTriptych";
import { CraftSection } from "@/components/landing/CraftSection";

export function LandingSections() {
  return (
    <>
      <div data-hs-section="hero"><HeroCarousel /></div>
      <div data-hs-section="arrivals"><NewArrivals /></div>
      <div data-hs-section="parts"><SevenPartsSection /></div>
      <div data-hs-section="made"><MadeToOrderSection /></div>
      <div data-hs-section="categories"><CategoryTriptych /></div>
      <div data-hs-section="craft"><CraftSection /></div>
    </>
  );
}

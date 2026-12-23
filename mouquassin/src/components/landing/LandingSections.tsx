import { ArtOfShoe } from "@/components/landing/ArtOfShoe";
import { CategoryTriptych } from "@/components/landing/CategoryTriptych";
import { CraftSection } from "@/components/landing/CraftSection";
import { NewArrivals } from "@/components/landing/NewArrivals";

export function LandingSections() {
  return (
    <>
      <NewArrivals />
      <ArtOfShoe id="philosophy" />
      <CategoryTriptych />
      <CraftSection id="craft" />
    </>
  );
}

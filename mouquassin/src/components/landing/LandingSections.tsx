import { ArtOfShoe } from "@/components/landing/ArtOfShoe";
import { CategoryTriptych } from "@/components/landing/CategoryTriptych";
import { CraftSection } from "@/components/landing/CraftSection";
import { NewArrivals } from "@/components/landing/NewArrivals";
import { SectionCurtainPinned, SectionCurtainOver } from "@/components/motion/SectionCurtain";

export function LandingSections() {
  return (
    <>
      <NewArrivals />
      <ArtOfShoe id="philosophy" />
      <SectionCurtainPinned>
        <CategoryTriptych />
      </SectionCurtainPinned>
      <SectionCurtainOver>
        <CraftSection id="craft" />
      </SectionCurtainOver>
    </>
  );
}

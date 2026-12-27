import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroCarousel } from "@/components/landing/HeroCarousel";
import { IntroCurtain } from "@/components/motion/IntroCurtain";
import { LandingSections } from "@/components/landing/LandingSections";
import { Analytics } from "@vercel/analytics/next";
import { SiteTracker } from "@/components/analytics/SiteTracker";
import Image from "next/image";

export default function HomePage() {
  return (
    <>
      <IntroCurtain>
        <div className="flex flex-col items-center justify-center">
          <Image
            src="https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804013/lyzane/logo1v1.png"
            alt="Lyzane"
            width={80}
            height={80}
            className="mb-4 h-16 w-16"
            priority
          />
          <Image
            src="https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804014/lyzane/title-nobg.png"
            alt="Lyzane"
            width={400}
            height={80}
            className="h-auto w-48"
            priority
          />
        </div>
      </IntroCurtain>
      <Navbar />
      <main>
        <HeroCarousel />
        <LandingSections />
      </main>
      <Footer />
      <Analytics />
      <SiteTracker />
    </>
  );
}

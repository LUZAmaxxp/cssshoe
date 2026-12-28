import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LandingSections } from "@/components/landing/LandingSections";
import HomeScroll from "@/components/motion/HomeScroll";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default function Home() {
  return (
    <>
      <Navbar />
      <HomeScroll>
        <LandingSections />
      </HomeScroll>
      <Footer />
    </>
  );
}

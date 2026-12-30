import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HomeScrollPage } from "@/components/landing/HomeScrollPage";
import { Analytics } from "@vercel/analytics/next";
import { SiteTracker } from "@/components/analytics/SiteTracker";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <HomeScrollPage />
      </main>
      <Footer />
      <Analytics />
      <SiteTracker />
    </>
  );
}

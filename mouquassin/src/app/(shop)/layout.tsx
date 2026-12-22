import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SiteTracker } from "@/components/analytics/SiteTracker";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar alwaysSolid />
      {children}
      <Footer />
      <SiteTracker />
    </>
  );
}

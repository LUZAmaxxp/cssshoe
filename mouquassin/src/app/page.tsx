import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HomeScrollPage } from "@/components/landing/HomeScrollPage";
import { connectToDatabase } from "@/lib/db";
import Product from "@/models/Product";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

type LeanProduct = {
  _id: any;
  name: string;
  slug?: string;
  price: number;
  compareAtPrice?: number | null;
  coverImage?: string;
  images?: string[];
  sizes?: string[];
  stock?: Map<string, number> | Record<string, number> | null;
};

function inStockSizes(p: LeanProduct): string[] {
  const sizes = Array.isArray(p.sizes) ? p.sizes : [];
  const stock = p.stock as any;
  if (!stock) return sizes;
  const get = (k: string) => {
    if (stock instanceof Map) return stock.get(k);
    return stock[k];
  };
  return sizes.filter((s) => {
    const v = get(s);
    return typeof v === "number" ? v > 0 : true;
  });
}

async function getFeaturedProduct() {
  await connectToDatabase();
  let p = await Product.findOne({ isArchived: false, featuredOnHome: true }).sort({ createdAt: -1 }).lean<LeanProduct | null>();
  if (!p) {
    p = await Product.findOne({ isArchived: false }).sort({ createdAt: -1 }).lean<LeanProduct | null>();
  }
  if (!p) return null;
  const sizes = inStockSizes(p);
  return {
    id: String(p._id),
    slug: p.slug || String(p._id),
    name: p.name,
    priceMAD: p.price,
    compareAtPrice: typeof p.compareAtPrice === "number" ? p.compareAtPrice : null,
    mainImage: p.coverImage || (p.images && p.images[0]) || "",
    images: Array.isArray(p.images) ? p.images : [],
    sizes,
    inStock: sizes.length > 0,
  };
}

export default async function Home() {
  const featured = await getFeaturedProduct();
  return (
    <>
      <Navbar />
      <HomeScrollPage featured={featured} />
      <Footer />
    </>
  );
}

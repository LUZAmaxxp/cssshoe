import { MetadataRoute } from "next";
import { connectToDatabase } from "@/lib/db";
import Product from "@/models/Product";

const BASE_URL = "https://lyzane.ma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = [
    { url: BASE_URL, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 1.0 },
    { url: `${BASE_URL}/shop`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.9 },
  ];

  let productPages: MetadataRoute.Sitemap = [];

  try {
    await connectToDatabase();
    const products = await Product.find({ isArchived: false })
      .select("_id slug updatedAt createdAt")
      .limit(500)
      .lean();
    productPages = products.map((p) => ({
      url: `${BASE_URL}/shop/${p.slug || p._id.toString()}`,
      lastModified: p.updatedAt || p.createdAt || new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));
  } catch {
    // silent — static pages still returned
  }

  return [...staticPages, ...productPages];
}

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  fetchProductBySlug,
  fetchRelatedProducts,
  trackProductView,
} from "@/lib/shop-data";
import { ProductDetail } from "@/components/shop/ProductDetail";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug).catch(() => null);

  if (!product) {
    return { title: "Product not found" };
  }

  const description = product.description.slice(0, 160);
  const canonical = `/shop/${product.slug || product._id}`;
  return {
    title: product.name,
    description,
    alternates: { canonical },
    openGraph: {
      title: product.name,
      description,
      url: canonical,
      type: "website",
      images: product.images[0] ? [{ url: product.images[0] }] : [],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);

  if (!product) notFound();

  // Legacy _id URLs redirect to the canonical slug URL. In Next 16's streaming
  // document responses this emits a client-side meta refresh (not a 307).
  if (/^[0-9a-fA-F]{24}$/.test(slug) && product.slug && product.slug !== slug) {
    redirect(`/shop/${product.slug}`);
  }

  await trackProductView(product._id);
  const related = await fetchRelatedProducts(product._id, product.category);

  return <ProductDetail product={product} related={related} />;
}

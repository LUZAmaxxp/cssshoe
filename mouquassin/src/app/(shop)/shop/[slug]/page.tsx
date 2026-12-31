import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  fetchProductBySlug,
  fetchProductProof,
  fetchProductReviews,
  fetchRelatedProducts,
  fetchTopReview,
  getReviewStats,
  trackProductView,
} from "@/lib/shop-data";
import { ProductDetail } from "@/components/shop/ProductDetail";
import { ReviewsSection, ReviewsSectionSkeleton } from "@/components/reviews/ReviewsSection";
import { RatingLink } from "@/components/reviews/RatingLink";
import { FeaturedQuote } from "@/components/reviews/FeaturedQuote";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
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

  if (!product) {
    return (
      <main className="container mx-auto px-4 py-16 pt-24 text-center min-h-[60vh] flex flex-col items-center justify-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-brass-ink mb-4">Lyzane</p>
        <h1 className="font-heading text-3xl md:text-4xl text-ink mb-4">Coming soon</h1>
        <p className="text-muted-foreground mb-8 max-w-md">
          This product will be available soon.
        </p>
        <Link
          href="/shop"
          className="bg-ink text-surface px-8 py-3 text-sm tracking-widest uppercase hover:bg-brass hover:text-charcoal transition-colors"
        >
          Browse the collection
        </Link>
      </main>
    );
  }

  // Legacy _id URLs redirect to the canonical slug URL. In Next 16's streaming
  // document responses this emits a client-side meta refresh (not a 307).
  if (/^[0-9a-fA-F]{24}$/.test(slug) && product.slug && product.slug !== slug) {
    redirect(`/shop/${product.slug}`);
  }

  // Fire-and-forget: don't block render on the analytics write.
  trackProductView(product._id);

  // Same-category products, proof stats, and the approved reviews data.
  const [related, proof, reviewsData, reviewStats, topReview] = await Promise.all([
    fetchRelatedProducts(product._id, product.category),
    fetchProductProof(product._id),
    fetchProductReviews({ productId: product._id }),
    getReviewStats(product._id),
    fetchTopReview(product._id),
  ]);

  const reviewSummary = {
    count: reviewStats.count,
    average: reviewStats.average,
  };

  return (
    <ProductDetail
      product={product}
      related={related}
      proof={proof}
      reviews={reviewsData.reviews}
      reviewSummary={reviewSummary}
      ratingLink={<RatingLink average={reviewStats.average} count={reviewStats.count} />}
      featuredQuote={
        topReview ? <FeaturedQuote review={topReview} count={reviewStats.count} /> : null
      }
      reviewsSection={
        <Suspense fallback={<ReviewsSectionSkeleton />}>
          <ReviewsSection
            productId={product._id}
            productName={product.name}
            stats={reviewStats}
            firstPage={reviewsData}
            topReview={topReview}
          />
        </Suspense>
      }
    />
  );
}

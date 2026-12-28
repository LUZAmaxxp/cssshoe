import { Suspense } from "react";
import type { Metadata } from "next";
import { getServerT } from "@/i18n/server";
import { fetchShopPageData, fetchShopFilters } from "@/lib/shop-data";
import { ShopContent } from "./ShopContent";
import { Skeleton } from "@/components/ui/Skeleton";

interface ShopPageProps {
  searchParams: Promise<{
    category?: string | string[];
    search?: string | string[];
    sort?: string | string[];
    minPrice?: string | string[];
    maxPrice?: string | string[];
    size?: string | string[];
  }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  const title = t("shop.collectionTitle");
  const description = t("shop.subtitle");
  return {
    title,
    description,
    alternates: { canonical: "/shop" },
    openGraph: {
      title,
      description,
      url: "/shop",
      type: "website",
    },
  };
}

function ShopSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4" aria-busy="true">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i}>
          <Skeleton shape="media" />
          <div className="mt-3 space-y-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface ShopFilters {
  category: string;
  search: string;
  sort: string;
  minPrice: string;
  maxPrice: string;
  size: string;
}

async function ShopGrid({ filters }: { filters: ShopFilters }) {
  const [{ products, pagination }, { categories, sizes }] = await Promise.all([
    fetchShopPageData(
      {
        category: filters.category || undefined,
        search: filters.search || undefined,
        minPrice: filters.minPrice || undefined,
        maxPrice: filters.maxPrice || undefined,
        size: filters.size || undefined,
      },
      filters.sort || undefined
    ),
    fetchShopFilters(),
  ]);

  return (
    <ShopContent
      key={JSON.stringify(filters)}
      filters={filters}
      initialProducts={products}
      initialPagination={pagination}
      initialCategories={categories}
      initialSizes={sizes}
    />
  );
}

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const filters: ShopFilters = {
    category: first(params.category),
    search: first(params.search),
    sort: first(params.sort),
    minPrice: first(params.minPrice),
    maxPrice: first(params.maxPrice),
    size: first(params.size),
  };
  const t = await getServerT();

  return (
    <main className="container mx-auto px-4 py-6 pt-20 md:py-8 md:pt-24">
      <h1 className="text-2xl md:text-3xl font-heading text-charcoal mb-1 md:mb-2">
        {t("shop.collectionTitle")}
      </h1>
      <p className="text-sm md:text-base text-muted-foreground mb-5 md:mb-8">
        {filters.search ? `${t("shop.searchResults")} “${filters.search}”` : t("shop.subtitle")}
      </p>
      <Suspense fallback={<ShopSkeleton />}>
        <ShopGrid filters={filters} />
      </Suspense>
    </main>
  );
}

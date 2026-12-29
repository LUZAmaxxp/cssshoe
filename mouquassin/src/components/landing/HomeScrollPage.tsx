'use client';

import { useMemo } from 'react';
import HomeScroll from '@/components/landing/scroll/HomeScroll';
import { useLocale } from '@/i18n/context';
import { HeroCarousel } from '@/components/landing/HeroCarousel';
import { NewArrivals } from '@/components/landing/NewArrivals';
import { SevenPartsSection } from '@/components/landing/SevenPartsSection';
import { MadeToOrderSection } from '@/components/landing/MadeToOrderSection';
import { CategoryTriptych } from '@/components/landing/CategoryTriptych';
import { CraftSection } from '@/components/landing/CraftSection';
import { BuyBar } from '@/components/landing/BuyBar';

interface FeaturedProduct {
  id: string;
  slug: string;
  name: string;
  priceMAD: number;
  compareAtPrice: number | null;
  mainImage: string;
  images: string[];
  sizes: string[];
  inStock: boolean;
}

export function HomeScrollPage({ featured }: { featured: FeaturedProduct | null }) {
  const { locale } = useLocale();

  const sections = useMemo(() => ({
    hero: <HeroCarousel />,
    arrivals: <NewArrivals />,
    parts: <SevenPartsSection />,
    made: <MadeToOrderSection />,
    categories: <CategoryTriptych />,
    craft: <CraftSection />,
  }), []);

  return (
    <HomeScroll
      lang={locale}
      base="/transitions"
      sections={sections}
      buyBar={<BuyBar product={featured} />}
    />
  );
}

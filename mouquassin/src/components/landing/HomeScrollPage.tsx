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
import { useBuySelection } from '@/lib/buy-selection';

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
  const { selection, setSize } = useBuySelection(featured);

  const sections = useMemo(() => ({
    hero: <HeroCarousel />,
    arrivals: <NewArrivals featured={featured} />,
    parts: <SevenPartsSection />,
    made: <MadeToOrderSection />,
    categories: <CategoryTriptych />,
    craft: <CraftSection />,
  }), [featured]);

  return (
    <HomeScroll
      lang={locale}
      base="/transitions"
      sections={sections}
      buyBar={<BuyBar key={selection?.product.id ?? 'none'} product={selection?.product ?? null} chosenSize={selection?.size ?? null} onSize={setSize} />}
    />
  );
}

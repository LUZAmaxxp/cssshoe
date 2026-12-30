'use client';

import HomeScroll from '@/components/landing/scroll/HomeScroll';
import { HeroCarousel } from '@/components/landing/HeroCarousel';
import { SevenPartsSection } from '@/components/landing/SevenPartsSection';
import { NewArrivals } from '@/components/landing/NewArrivals';
import { CategoryTriptych } from '@/components/landing/CategoryTriptych';
import { CraftSection } from '@/components/landing/CraftSection';
import { useLocale } from '@/i18n/context';

export function HomeScrollPage() {
  const { locale } = useLocale();

  return (
    <>
      <HomeScroll
        lang={locale}
        base="/transitions"
        order={['hero', 'arrivals', 'parts']}
        sections={{
          hero: <HeroCarousel />,
          arrivals: <NewArrivals />,
          parts: <SevenPartsSection />,
        }}
      />
      <CategoryTriptych />
      <CraftSection id="craft" />
    </>
  );
}

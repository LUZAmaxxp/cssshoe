'use client';
import { useEffect, useState } from 'react';

/** What the buy bar needs to know about a pair. Same fields as FeaturedProduct in HomeScrollPage.tsx. */
export interface BuyProduct {
  id: string;
  slug: string;
  name: string;
  priceMAD: number;
  compareAtPrice: number | null;
  mainImage: string;
  images: string[];
  /** Sizes in stock. Empty: the pair is chosen on its own page. */
  sizes: string[];
  inStock: boolean;
}
export interface BuySelection { product: BuyProduct; size: string | null }

const EVENT = 'buy:select';

/** Called when the visitor picks a pair or a size, in a section or in the buy bar. Both show the same choice. */
export function selectForBuyBar(selection: BuySelection) {
  window.dispatchEvent(new CustomEvent<BuySelection>(EVENT, { detail: selection }));
}

/** The pair and size the visitor is looking at. Starts with the featured pair. */
export function useBuySelection(featured: BuyProduct | null) {
  const [selection, setSelection] = useState<BuySelection | null>(featured ? { product: featured, size: null } : null);
  useEffect(() => {
    const follow = (e: Event) => setSelection((e as CustomEvent<BuySelection>).detail);
    window.addEventListener(EVENT, follow);
    return () => window.removeEventListener(EVENT, follow);
  }, []);
  const setSize = (size: string | null) => { if (selection) selectForBuyBar({ ...selection, size }); };
  return { selection, setSize };
}

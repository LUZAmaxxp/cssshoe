'use client';

import { useMemo, useState } from 'react';
import { useLocale } from '@/i18n/context';
import { useCartStore } from '@/stores/cart';
import './BuyBar.css';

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

const TEXT = {
  en: { choose: 'Choose your size', add: 'Add to bag', added: 'In your bag, size {size}', go: 'Go to bag' },
  fr: { choose: 'Choisir votre pointure', add: 'Ajouter au panier', added: 'Dans votre panier, pointure {size}', go: 'Voir le panier' },
  ar: { choose: 'اختر مقاسك', add: 'أضف إلى السلة', added: 'في سلتك، مقاس {size}', go: 'اذهب إلى السلة' },
} as const;

function formatMAD(v: number) {
  return `${Math.round(v)} MAD`;
}

export function BuyBar({ product }: { product: FeaturedProduct | null }) {
  const { locale } = useLocale();
  const t = TEXT[(locale as keyof typeof TEXT)] || TEXT.en;
  const ensureItem = useCartStore((s) => s.ensureItem);
  const items = useCartStore((s) => s.items);
  const [size, setSize] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const inBagSize = useMemo(() => {
    if (!product) return null;
    const found = items.find((i) => i.productId === product.id);
    return found?.size ?? null;
  }, [items, product]);

  if (!product) return <div className="hs-buybar hs-buybar--empty" aria-hidden="true" />;

  const image = product.mainImage || product.images[0] || '';
  const sizes = product.sizes || [];

  const onAdd = () => {
    if (!size) return;
    ensureItem({ productId: product.id, name: product.name, price: product.priceMAD, size, image });
  };

  return (
    <div className="hs-buybar" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <div className="hs-buybar-left">
        {image ? <img className="hs-buybar-photo" src={image} alt="" /> : <div className="hs-buybar-photo" />}
        <div style={{ minWidth: 0 }}>
          <div className="hs-buybar-name">{product.name}</div>
          <div className="hs-buybar-price" dir="ltr">{formatMAD(product.priceMAD)}</div>
        </div>
      </div>
      <div className="hs-buybar-right">
        {inBagSize ? (
          <>
            <span className="hs-buybar-status">{t.added.replace('{size}', inBagSize)}</span>
            <a className="hs-buybar-link" href="/cart">{t.go}</a>
          </>
        ) : size ? (
          <>
            <span className="hs-buybar-status" dir="ltr">{size}</span>
            <button type="button" className="hs-buybar-btn hs-buybar-btn--burgundy" onClick={onAdd}>{t.add}</button>
          </>
        ) : open ? (
          <div className="hs-buybar-sizes" aria-label={t.choose}>
            {sizes.map((s) => (
              <button key={s} type="button" className="hs-buybar-size" onClick={() => setSize(s)}>{s}</button>
            ))}
          </div>
        ) : (
          <button type="button" className="hs-buybar-btn" onClick={() => setOpen(true)}>{t.choose}</button>
        )}
      </div>
    </div>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { useLocale } from '@/i18n/context';
import { useCartStore } from '@/stores/cart';
import { displayName, formatPrice } from '@/lib/product-display';
import { trackMetaEvent } from '@/lib/meta-pixel';
import arrivalsText from '@/locales/landing/arrivals.json';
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

type L = 'en' | 'fr' | 'ar';
const TEXT = {
  en: { choose: 'Choose your size', add: 'Add to bag', addSize: 'Add to bag, {size}', added: 'In your bag, size {size}', go: 'Go to bag' },
  fr: { choose: 'Choisir votre pointure', add: 'Ajouter au panier', addSize: 'Ajouter au panier, {size}', added: 'Dans votre panier, pointure {size}', go: 'Voir le panier' },
  ar: { choose: 'اختر مقاسك', add: 'أضف إلى السلة', addSize: 'أضف إلى السلة، {size}', added: 'في سلتك، مقاس {size}', go: 'اذهب إلى السلة' },
} as const;

export function BuyBar({
  product,
  chosenSize = null,
  onSize,
}: {
  product: FeaturedProduct | null;
  chosenSize?: string | null;
  onSize?: (size: string) => void;
}) {
  const { locale } = useLocale();
  const lang = ((locale as L) in TEXT ? locale : 'en') as L;
  const t = TEXT[lang];
  const details = (arrivalsText as any)[lang]?.showcase?.details || (arrivalsText as any).en.showcase.details;
  const ensureItem = useCartStore((s) => s.ensureItem);
  const items = useCartStore((s) => s.items);
  const [localSize, setLocalSize] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const size = chosenSize ?? localSize;

  const inBagSize = useMemo(() => {
    if (!product) return null;
    const found = items.find((i) => i.productId === product.id);
    return found?.size ?? null;
  }, [items, product]);

  if (!product) return <div className="hs-buybar hs-buybar--empty" aria-hidden="true" />;

  const image = product.mainImage || product.images[0] || '';
  const sizes = product.sizes || [];
  const dn = displayName(product.name);
  const nameLine = dn.variant ? `${dn.name}, ${dn.variant}` : dn.name;

  const pickSize = (s: string) => {
    if (onSize) onSize(s);
    else setLocalSize(s);
  };

  const onAdd = () => {
    if (!size) return;
    ensureItem({ productId: product.id, name: product.name, price: product.priceMAD, size, image });
    trackMetaEvent('AddToCart', {
      content_ids: [product.id],
      content_type: 'product',
      content_name: product.name,
      value: product.priceMAD,
      currency: 'MAD',
    });
  };

  return (
    <div className="hs-buybar" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <div className="hs-buybar-left">
        {image ? <img className="hs-buybar-photo" src={image} alt="" /> : <div className="hs-buybar-photo" />}
        <div style={{ minWidth: 0 }}>
          <div className="hs-buybar-name">{nameLine}</div>
          <div className="hs-buybar-price" dir="ltr">{formatPrice(product.priceMAD)}</div>
        </div>
      </div>
      <div className="hs-buybar-right">
        {inBagSize ? (
          <>
            <span className="hs-buybar-status">{t.added.replace('{size}', inBagSize)}</span>
            <a className="hs-buybar-link" href="/cart">{t.go}</a>
          </>
        ) : sizes.length === 0 ? (
          <a className="hs-buybar-btn hs-buybar-btn--link" href={`/shop/${product.slug}`}>{details}</a>
        ) : size ? (
          <button type="button" className="hs-buybar-btn hs-buybar-btn--burgundy" onClick={onAdd}>
            {t.addSize.replace('{size}', size)}
          </button>
        ) : open ? (
          <div className="hs-buybar-sizes" aria-label={t.choose}>
            {sizes.map((s) => (
              <button key={s} type="button" className="hs-buybar-size" onClick={() => pickSize(s)}>{s}</button>
            ))}
          </div>
        ) : (
          <button type="button" className="hs-buybar-btn" onClick={() => setOpen(true)}>{t.choose}</button>
        )}
      </div>
    </div>
  );
}

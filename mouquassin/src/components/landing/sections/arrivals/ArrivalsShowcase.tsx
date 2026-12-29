'use client';

import { useState, type CSSProperties } from 'react';
import { LandingLink } from '../link';
import '../base.css';
import './arrivals.css';

export interface ArrivalPair {
  id: string; href: string;
  /** Short name without the brand, for example "Essential". */
  name: string;
  /** Colour or version, for example "Black". Leave out when there is none. */
  variant?: string;
  /** Main photo first, then up to three more views. */
  photos: string[];
  /** Part of the photo that must stay visible, for example "50% 60%". */
  focus?: string;
  /** Already formatted, for example "239 DH". Leave out when there is none: never invent one. */
  price?: string;
  /** Sizes in stock. Empty or left out: the visitor is sent to the product page. */
  sizes?: string[];
}
export interface ArrivalsStrings {
  sizes: string; chosen: string; details: string; pairs: string; views: string; view: string;
}
export interface ArrivalsShowcaseProps {
  title: string;
  seeAll: { label: string; href: string };
  /** 1 to 5. With one pair, the small pictures are its other views. */
  items: ArrivalPair[];
  strings: ArrivalsStrings;
  /** The pair and size in the buy bar, so that the section and the bar always agree. */
  selected: { id: string; size: string | null } | null;
  /** A pair, or a pair and a size, was picked. The buy bar follows. */
  onSelect: (item: ArrivalPair, size: string | null) => void;
}

/** One pair at a time, large, with its price and sizes in plain sight. */
export function ArrivalsShowcase({ title, seeAll, items, strings: s, selected, onSelect }: ArrivalsShowcaseProps) {
  const pairs = items.slice(0, 5);
  const [at, setAt] = useState(0);
  const [view, setView] = useState(0);
  const item = pairs[Math.min(at, pairs.length - 1)];
  if (!item) return null;

  const size = selected?.id === item.id ? selected.size : null;
  const single = pairs.length === 1;
  const views = item.photos.slice(0, 4);
  const shots = single ? views : pairs.map((p) => p.photos[0]);
  const current = single ? view : at;
  const pickPair = (i: number) => { setAt(i); onSelect(pairs[i], null); };
  const pickSize = (v: string) => onSelect(item, v === size ? null : v);

  return (
    <section id="new-arrivals" className="lza" aria-labelledby="lza-h">
      <div className="lza-in">
        <div className="lza-top">
          <h2 id="lza-h" className="lz-h2">{title}</h2>
          <LandingLink className="lz-tl" href={seeAll.href}>{seeAll.label}</LandingLink>
        </div>
        <div className="lza-photo">
          <div className="lza-shots">
            {shots.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={`${i}-${src}`} src={src} data-on={i === current} alt={i === current ? [item.name, item.variant].filter(Boolean).join(', ') : ''} aria-hidden={i !== current} loading={i ? 'lazy' : 'eager'} decoding="async" style={{ '--focus': (single ? item.focus : pairs[i].focus) ?? '50% 50%' } as CSSProperties} />
            ))}
          </div>
        </div>
        <div className="lza-info">
          <div className="lza-name" aria-live="polite">
            <h3><LandingLink href={item.href}>{item.name}</LandingLink></h3>
            {(item.variant || item.price) && <p>{item.variant && <span>{item.variant}</span>}{item.price && <b dir="ltr">{item.price}</b>}</p>}
          </div>
          {!!item.sizes?.length && (
            <div className="lza-sizes">
              <p id="lza-sz">{size ? s.chosen.replace('{size}', size) : s.sizes}</p>
              <div role="group" aria-labelledby="lza-sz" dir="ltr">
                {item.sizes.map((v) => <button key={v} type="button" aria-pressed={v === size} onClick={() => pickSize(v)}>{v}</button>)}
              </div>
            </div>
          )}
          <LandingLink className="lz-tl lza-more" href={item.href}>{s.details}</LandingLink>
        </div>
        {shots.length > 1 && (
          <div className="lza-thumbs" role="group" aria-label={single ? s.views : s.pairs}>
            {shots.map((src, i) => (
              <button key={`${i}-${src}`} type="button" aria-pressed={i === current} aria-label={single ? s.view.replace('{n}', String(i + 1)) : [pairs[i].name, pairs[i].variant].filter(Boolean).join(', ')} onClick={() => (single ? setView(i) : pickPair(i))}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** Same size and shape as the real section, so nothing jumps when the pairs arrive. Also shown when there is no pair to show. */
export function ArrivalsWaiting({ title, seeAll, busy }: { title: string; seeAll: { label: string; href: string }; busy: boolean }) {
  return (
    <section id="new-arrivals" className="lza" aria-busy={busy}>
      <div className="lza-in">
        <div className="lza-top"><h2 className="lz-h2">{title}</h2><LandingLink className="lz-tl" href={seeAll.href}>{seeAll.label}</LandingLink></div>
        <div className="lza-photo"><div className="lza-shots" /></div>
        <div className="lza-info" />
      </div>
    </section>
  );
}

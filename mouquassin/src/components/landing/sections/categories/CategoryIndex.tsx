'use client';

import { useState } from 'react';
import { LandingLink } from '../link';
import '../base.css';
import './categories.css';

export interface CategoryItem { id: string; name: string; href: string; image: string }

/** Large names beside one large picture. Pointing at or focusing a name changes the picture. On phones each name sits on its own picture. */
export function CategoryIndex({ title, items }: { title: string; items: CategoryItem[] }) {
  const [on, setOn] = useState(items[0]?.id);
  if (!items.length) return null;
  return (
    <section id="categories" className="lzc" aria-labelledby="lzc-h">
      <div className="lzc-pic" aria-hidden="true">
        {items.map((k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k.id} src={k.image} alt="" loading="lazy" style={{ opacity: k.id === on ? 1 : 0, transform: k.id === on ? 'none' : 'scale(1.05)' }} />
        ))}
      </div>
      <div className="lzc-list">
        <h2 id="lzc-h">{title}</h2>
        {items.map((k) => (
          <LandingLink key={k.id} href={k.href} data-on={k.id === on} onMouseEnter={() => setOn(k.id)} onFocus={() => setOn(k.id)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={k.image} alt="" loading="lazy" />
            <span>{k.name}</span>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6" /></svg>
          </LandingLink>
        ))}
      </div>
    </section>
  );
}

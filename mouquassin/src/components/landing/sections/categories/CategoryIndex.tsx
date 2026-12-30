import { type CSSProperties } from 'react';
import { LandingLink } from '../link';
import '../base.css';
import './categories.css';

export interface CategoryItem {
  id: string; name: string; href: string; image: string;
  /** Part of the photo that must stay visible, for example "50% 30%". */
  focus?: string;
  /** One short true line, for example "12 pairs". Leave out when it is not known: never invent one. */
  note?: string;
}

/** Every category is a photo with its name under it. All of them are visible at once and work the same with mouse, finger and keyboard. */
export function CategoryIndex({ title, items }: { title: string; items: CategoryItem[] }) {
  if (!items.length) return null;
  return (
    <section id="categories" className="lzc" aria-labelledby="lzc-h">
      <div className="lzc-in">
        <h2 id="lzc-h" className="lz-h2 lzc-top">{title}</h2>
        <div className="lzc-list" data-count={Math.min(items.length, 3)}>
          {items.slice(0, 3).map((k) => (
            <LandingLink key={k.id} href={k.href}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <div className="lzc-pic"><img src={k.image} alt="" loading="eager" decoding="async" style={{ '--focus': k.focus ?? '50% 50%' } as CSSProperties} /></div>
              <span className="lzc-name"><b>{k.name}</b>{k.note && <small>{k.note}</small>}
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6" /></svg>
              </span>
            </LandingLink>
          ))}
        </div>
      </div>
    </section>
  );
}

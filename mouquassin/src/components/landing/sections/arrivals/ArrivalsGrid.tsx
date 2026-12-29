import { LandingLink } from '../link';
import '../base.css';
import './arrivals.css';

export interface Arrival {
  id: string; name: string; href: string; image: string;
  /** Already formatted, for example "239 DH". Leave out when there is none: never invent one. */
  price?: string;
  /** Sizes in stock. Leave out or empty to show none. */
  sizes?: (number | string)[];
  /** 'cover' for photos with their own background (default). 'contain' for cut-outs and for renders on #e3dbcd. */
  fit?: 'cover' | 'contain';
}
export interface ArrivalsGridProps {
  title: string;
  seeAll: { label: string; href: string };
  /** The first one is large. Works with 1 to 5. */
  items: Arrival[];
  /** Turns a product name into the spoken name of its size buttons. */
  sizesLabel: (name: string) => string;
  onAddSize?: (item: Arrival, size: number | string) => void;
}

/** One large pair and up to four more. Nothing moves by itself and nothing is dimmed. On phones it is a row to swipe. */
export function ArrivalsGrid({ title, seeAll, items, sizesLabel, onAddSize }: ArrivalsGridProps) {
  const shown = items.slice(0, 5);
  if (!shown.length) return null;
  const [first, ...rest] = shown;
  return (
    <section id="new-arrivals" className="lza" aria-labelledby="lza-h">
      <div className="lz-w">
        <div className="lza-top">
          <h2 id="lza-h" className="lz-big">{title}</h2>
          <LandingLink className="lz-tl" href={seeAll.href}>{seeAll.label}</LandingLink>
        </div>
        <ul className="lza-g" data-count={shown.length}>
          <li key={first.id} className="lza-t" data-fit={first.fit ?? 'cover'} data-hero-tile="1">
            <div data-tile-picture>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img data-tile-img src={first.image} alt="" loading="eager" />
            </div>
            <div data-tile-caption>
              <LandingLink className="lza-ta" href={first.href}><b>{first.name}</b>{first.price && <span dir="ltr">{first.price}</span>}</LandingLink>
            </div>
            {onAddSize && !!first.sizes?.length && (
              <div className="lza-ts" role="group" aria-label={sizesLabel(first.name)} dir="ltr">
                {first.sizes.slice(0, 6).map((s) => <button key={s} type="button" onClick={() => onAddSize(first, s)}>{s}</button>)}
              </div>
            )}
          </li>
          {rest.map((a) => (
            <li key={a.id} className="lza-t" data-fit={a.fit ?? 'cover'}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.image} alt="" loading="lazy" />
              <LandingLink className="lza-ta" href={a.href}><b>{a.name}</b>{a.price && <span dir="ltr">{a.price}</span>}</LandingLink>
              {onAddSize && !!a.sizes?.length && (
                <div className="lza-ts" role="group" aria-label={sizesLabel(a.name)} dir="ltr">
                  {a.sizes.slice(0, 6).map((s) => <button key={s} type="button" onClick={() => onAddSize(a, s)}>{s}</button>)}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

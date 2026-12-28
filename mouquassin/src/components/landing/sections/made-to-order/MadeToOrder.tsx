'use client';

import { useState } from 'react';
import { LandingLink } from '../link';
import '../base.css';
import './made-to-order.css';

const at = '/shoe3d/landing/leather';
/** Picture, swatch and ground for each id in READY_DESIGNS (lib/craft.ts). A design with no entry here is skipped. */
const LOOK: Record<string, { image: string; chip: string; ground: string }> = {
  cognac: { image: `${at}/cognac.webp`, chip: `${at}/chip-cognac.webp`, ground: '#1a110b' },
  oxblood: { image: `${at}/oxblood.webp`, chip: `${at}/chip-oxblood.webp`, ground: '#190c0f' },
  tobacco: { image: `${at}/tobacco.webp`, chip: `${at}/chip-tobacco.webp`, ground: '#17120c' },
  twoTone: { image: `${at}/two-tone.webp`, chip: `${at}/chip-two-tone.webp`, ground: '#1b1917' },
  midnight: { image: `${at}/midnight.webp`, chip: `${at}/chip-midnight.webp`, ground: '#0f131c' },
};

export interface MadeToOrderStrings { title: string; action: string; note: string; names: Record<string, string> }
export interface MadeToOrderProps {
  strings: MadeToOrderStrings;
  /** One entry per starting design: its id, and the link that opens it in Craft (craftHref). */
  designs: { id: string; href: string }[];
}

/** One large shoe. Pressing a leather changes the shoe, the ground and where the button leads. */
export function MadeToOrder({ strings: s, designs }: MadeToOrderProps) {
  const list = designs.filter((d) => LOOK[d.id]);
  const [id, setId] = useState(list[0]?.id);
  const now = list.find((d) => d.id === id) ?? list[0];
  if (!now) return null;
  const name = (k: string) => s.names[k] ?? k;
  return (
    <section id="made-to-order" className="lzl" aria-labelledby="lzl-h" style={{ backgroundColor: LOOK[now.id].ground }}>
      <div className="lzl-glow" />
      <div className="lzl-box" role="img" aria-label={name(now.id)}>
        {list.map((d) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={d.id} src={LOOK[d.id].image} alt="" loading="lazy" style={{ opacity: d === now ? 1 : 0, transform: d === now ? 'none' : 'translateX(5%)' }} />
        ))}
      </div>
      <div className="lz-grain" aria-hidden="true" />
      <div className="lz-w lzl-in">
        <h2 id="lzl-h" className="lz-big" style={{ maxWidth: '10ch', pointerEvents: 'none' }}>{s.title}</h2>
        <div className="lzl-bot">
          <div>
            <p aria-live="polite" style={{ margin: '0 0 20px', fontSize: 19, lineHeight: '28px' }}>{name(now.id)}</p>
            <div className="lzl-chips">
              {list.map((d) => (
                <button key={d.id} type="button" onClick={() => setId(d.id)} aria-pressed={d === now} aria-label={name(d.id)} style={{ backgroundImage: `url(${LOOK[d.id].chip})`, outline: d === now ? '2px dashed #c9a876' : undefined }} />
              ))}
            </div>
          </div>
          <div className="lzl-go">
            <LandingLink className="lz-b" href={now.href}>{s.action}</LandingLink>
            <p style={{ margin: 0, fontSize: 15, lineHeight: '24px', color: '#c9bfae', textAlign: 'center' }}>{s.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

'use client';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { createHomeScroll, type HomeScroll as Engine } from './home-scroll';
import data from './lyzane-transitions.json';
import './home-scroll.css';
import './sections-fit.css';
import './home-chrome.css';

type Id = 'hero' | 'arrivals' | 'parts' | 'made' | 'categories' | 'craft' | 'next';
const DEFAULT_ORDER: Id[] = ['hero', 'arrivals', 'parts', 'made', 'categories', 'craft'];

/** The home page sections and the buy bar.
 *  Menu links: <a href="#made"> works, and so does window.dispatchEvent(new CustomEvent('home:go', { detail: 'made' })). */
export default function HomeScroll({ sections, buyBar, lang = 'en', base = '/transitions', order }: { sections: Partial<Record<Id, ReactNode>>; buyBar?: ReactNode; lang?: string; base?: string; order?: Id[] }) {
  const ORDER = (order && order.length ? order : DEFAULT_ORDER).filter((id) => id in sections) as Id[];
  const track = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = track.current, view = stage.current, buy = bar.current;
    if (!root || !view) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let engine: Engine | null = null;
    const start = () => {
      const animate = !calm.matches && window.innerHeight >= (data as any).sectionsMustFit?.minimumHeight;
      if (animate && engine) return;
      if (!animate) { engine?.destroy(); engine = null; if (buy) { buy.style.transform = 'none'; buy.inert = false; } return; }
      engine = createHomeScroll({ track: root, stage: view, data, base, lang, onProgress: (p: any) => { if (!buy) return; buy.style.transform = `translateY(${(1 - p.buyBar) * 102}%)`; buy.inert = p.buyBar < 1; } } as any);
      hash();
    };
    const go = (id: string) => { if (!ORDER.includes(id as Id)) return false; if (engine) engine.goTo(id); else view.querySelector(`[data-scroll-section="${id}"]`)?.scrollIntoView(); return true; };
    const hash = () => { if (location.hash) go(location.hash.slice(1)); };
    const event = (e: Event) => { go((e as CustomEvent<string>).detail); };
    start();
    calm.addEventListener('change', start); window.addEventListener('resize', start); window.addEventListener('hashchange', hash); window.addEventListener('home:go', event);
    return () => { calm.removeEventListener('change', start); window.removeEventListener('resize', start); window.removeEventListener('hashchange', hash); window.removeEventListener('home:go', event); engine?.destroy(); };
  }, [base, lang]);

  return (
    <>
      <noscript><style>{`.hs-track{height:auto!important}.hs-stage{position:static!important;height:auto!important}.hs-section{position:relative!important;visibility:visible!important;height:100svh}.hs-buy{transform:none!important}`}</style></noscript>
      <div ref={track} className="hs-track" data-mode="stage" style={{ '--hs-screens': data.totalScreens + 1 } as CSSProperties}>
        <div ref={stage} className="hs-stage">
          {ORDER.map(id => <div key={id} className="hs-section" data-scroll-section={id}>{sections[id]}</div>)}
        </div>
      </div>
      {buyBar ? <div ref={bar} className="hs-buy">{buyBar}</div> : null}
    </>
  );
}

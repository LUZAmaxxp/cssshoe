// The craft film starts as a framed picture and opens to the full width of the page while it scrolls in.
import { canPin } from './lamp.js';
export function film(root) {
  if (root && root.closest && root.closest('[data-scroll-stage]')) return { dispose(){} };
  const media = root.querySelector('[data-film]'); if (!media || !canPin()) return { dispose() { } };
  const go = () => { const r = root.getBoundingClientRect(), t = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight * .92))), p = 1 - t * t * (3 - 2 * t); media.style.clipPath = p > .001 ? `inset(${(9 * p).toFixed(2)}% ${(16 * p).toFixed(2)}% ${(9 * p).toFixed(2)}%)` : 'none'; media.firstElementChild.style.transform = `scale(${(1 + .1 * p).toFixed(4)})`; };
  window.addEventListener('scroll', go, { passive: true, capture: true }); window.addEventListener('resize', go); go();
  return { dispose() { window.removeEventListener('scroll', go, true); window.removeEventListener('resize', go); } };
}

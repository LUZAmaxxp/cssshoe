// The shoe that comes apart. Every part is its own path-traced picture, so parts move, light up and close again separately.
import { canPin, travel } from './lamp.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = t => t * t * (3 - 2 * t);
const SPAN = { laces: [0, .56], cap: [.08, .62], upper: [.14, .74], insole: [.26, .82], welt: [.36, .9], sole: [.46, .95], heel: [.56, 1] };
/** Scroll plan: open, one stop for each part, close. */
const OPEN = .24, SHUT = .9;

/**
 * @param {HTMLElement} root  tall section with [data-pinned], [data-frame], img[data-part], [data-closed], [data-shade0], [data-shade1], button[data-row], [data-say], svg[data-lead]
 * @param {{size: [number, number], shift: Record<string, [number, number]>, tip: Record<string, [number, number]>, order: string[], say: Record<string, string>, name: Record<string, string>, all: [string, string]}} o
 */
export function apart(root, o) {
  const external = !!(o && o.external);
  const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)], frame = $('[data-frame]'), pinEl = $('[data-pinned]'), part = {}, row = {}, N = o.order.length;
  $$('img[data-part]').forEach(e => { part[e.dataset.part] = e; }); $$('button[data-row]').forEach(e => { row[e.dataset.row] = e; });
  const closed = $('[data-closed]'), s0 = $('[data-shade0]'), s1 = $('[data-shade1]'), say = $('[data-say]'), saying = $('[data-name]'), lead = $('[data-lead]'), path = lead && lead.querySelector('path'), dot = lead && lead.querySelector('circle');
  const pinned = canPin(), quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches; let k = pinned ? 0 : 1, goal = k, stop = null, hover = null, picked = null, shown, raf = 0, last = 0, dead = false, prog = 0; const maps = {};
  if (pinned) root.setAttribute('data-pin', '');
  function place() {
    const S = frame.clientWidth / o.size[0];
    for (const n of o.order) { const [a, b] = SPAN[n], t = 1 - soft(clamp((k - a) / (b - a))), [x, y] = o.shift[n]; if (part[n]) part[n].style.transform = `translate3d(${(-x * S * t).toFixed(2)}px,${(-y * S * t).toFixed(2)}px,0)`; }
    const c = 1 - clamp(k / .07); closed.style.opacity = String(c); closed.style.visibility = c ? '' : 'hidden'; const h = soft(clamp(k)); s0.style.opacity = String(1 - h); s1.style.opacity = String((h * (shown ? .3 : .6)).toFixed(3));
  }
  function mark() {
    const now = k > .93 ? hover || picked || stop : null; root.toggleAttribute('data-open', k > .93);
    for (const n of o.order) { if (row[n]) row[n].style.setProperty('--p', String(n === stop && !hover && !picked ? prog : n === now ? 1 : 0)); }
    if (now === shown) { if (now) line(now, false); return; } shown = now;
    for (const n of o.order) { if (part[n]) part[n].style.opacity = !now || n === now ? '1' : '.13'; if (row[n]) row[n].setAttribute('aria-pressed', String(n === now)); }
    const [h, p] = now ? [o.name[now], o.say[now]] : o.all; if (saying) saying.textContent = h; if (say) say.textContent = p; if (!quiet) for (const e of [saying, say]) if (e && e.animate) e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' });
    line(now, true); place();
  }
  function line(n, fresh) {
    if (!lead) return; if (!n || !row[n] || !row[n].offsetWidth) { lead.style.opacity = '0'; return; }
    const P = pinEl.getBoundingClientRect(), R = row[n].getBoundingClientRect(), F = frame.getBoundingClientRect(), S = F.width / o.size[0], x1 = R.right - P.left + 8, y1 = R.top + R.height / 2 - P.top, x2 = F.left - P.left + o.tip[n][0] * S, y2 = F.top - P.top + o.tip[n][1] * S, xm = Math.max(x1 + 12, x2 - Math.abs(y2 - y1) * .7);
    if (x2 < x1 + 16) { lead.style.opacity = '0'; return; } path.setAttribute('d', `M${x1} ${y1}H${xm}L${x2} ${y2}`); dot.setAttribute('cx', x2); dot.setAttribute('cy', y2); lead.style.opacity = '1';
    if (fresh && !quiet && lead.animate) { const L = x1 / P.width * 100; lead.animate([{ clipPath: `inset(0 ${100 - L}% 0 0)` }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' }); }
  }
  function tick(now) { raf = 0; if (dead) return; const dt = Math.min(50, now - (last || now)); last = now; const d = goal - k; if (Math.abs(d) < .001 || quiet) k = goal; else k += d * (1 - Math.pow(.0012, dt / 1000)); place(); mark(); if (k !== goal) wake(); else last = 0; }
  const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(tick); };
  function scroll() {
    if (pinned || external) { const p = external ? clamp((o.getP ? o.getP() : 0),0,1) : travel(root); if (p < OPEN) { goal = clamp(p / (OPEN * .86)); stop = null; } else if (p < SHUT) { goal = 1; const f = (p - OPEN) / (SHUT - OPEN) * N, i = Math.min(N - 1, Math.floor(f)); stop = o.order[i]; prog = clamp((f - i) * 1.15); } else { goal = 1 - clamp((p - SHUT) / ((1 - SHUT) * .8)); stop = null; } picked = null; }
    wake();
  }
  function pick(n) {
    if (!pinned) { picked = picked === n ? null : n; wake(); return; }
    const r = root.getBoundingClientRect(), i = o.order.indexOf(n), y = r.top + (r.height - window.innerHeight) * (OPEN + (SHUT - OPEN) * (i + .5) / N); let e = root.parentElement; while (e && !(e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; (e && e !== document.body && e !== document.documentElement ? e : window).scrollBy({ top: y, behavior: 'smooth' });
  }
  // Pointing at the shoe itself: read the see-through areas from a small copy of each picture.
  function hit(e) {
    if (e.pointerType === 'touch' || k < .97) return null; const F = frame.getBoundingClientRect(), X = (e.clientX - F.left) / F.width * o.size[0], Y = (e.clientY - F.top) / F.height * o.size[1];
    for (const n of ['laces', 'cap', 'upper', 'insole', 'welt', 'sole', 'heel']) { const im = part[n]; if (!im || !im.naturalWidth) continue; if (!maps[n]) { try { const c = document.createElement('canvas'), w = c.width = Math.ceil(im.naturalWidth / 6), h = c.height = Math.ceil(im.naturalHeight / 6), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); maps[n] = { w, h, d: g.getImageData(0, 0, w, h).data }; } catch (x) { maps[n] = { w: 0, h: 0 }; } }
      const m = maps[n], bx = im.offsetLeft / F.width * o.size[0], by = im.offsetTop / F.height * o.size[1], u = Math.floor((X - bx) / im.naturalWidth * m.w), v = Math.floor((Y - by) / im.naturalHeight * m.h); if (m.w && u >= 0 && v >= 0 && u < m.w && v < m.h && m.d[(v * m.w + u) * 4 + 3] > 90) return n; } return null;
  }
  const over = e => { const h = hit(e); frame.style.cursor = h ? 'pointer' : ''; if (h !== hover) { hover = h; wake(); } }, off = () => { hover = null; wake(); }, tap = e => { const h = hit(e); if (h) pick(h); };
  const clicks = o.order.map(n => { const f = () => pick(n); if (row[n]) row[n].addEventListener('click', f); return [row[n], f]; });
  frame.addEventListener('pointermove', over); frame.addEventListener('pointerleave', off); frame.addEventListener('click', tap); const ro = new ResizeObserver(() => { place(); if (shown) line(shown, false); }); ro.observe(frame);
  if (!external) { window.addEventListener('scroll', scroll, { passive: true, capture: true }); window.addEventListener('resize', scroll); }
  if (pinned && !external) { const p = travel(root); k = p < OPEN ? clamp(p / OPEN) : 1; }
  if (external) { k = 0; goal = 0; }
  place(); scroll();
  const api = { dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); if (!external) { window.removeEventListener('scroll', scroll, true); window.removeEventListener('resize', scroll); } frame.removeEventListener('pointermove', over); frame.removeEventListener('pointerleave', off); frame.removeEventListener('click', tap); clicks.forEach(([e, f]) => e && e.removeEventListener('click', f)); }, setP(p){ if (o) o.getP = () => clamp(p,0,1); scroll(); place(); mark(); }, _dbg(){ return {k,goal,external,pinned,dead,hasRaf:!!raf}; } };
  root.__hsApartApi = api;
  return api;
}

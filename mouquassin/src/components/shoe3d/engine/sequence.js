/* eslint-disable */
// Plays path-traced frames by scroll or drag. Plain 2D canvas: no WebGL, no three.js.
/**
 * @param {HTMLCanvasElement} canvas  sits over the still picture and stays empty until the frames are ready
 * @param {{frames: string[], pos?: [number, number], start?: number, drag?: boolean, fit?: 'cover'|'contain', onChange?: (k: number) => void}} o
 */
export function sequence(canvas, o) {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)'), ctx = canvas.getContext('2d'), N = o.frames.length, im = [];
  let k = o.start || 0, to = k, held = 0, raf = 0, dead = false, loaded = 0, ready = false, x0 = null; const clamp = v => Math.min(1, Math.max(0, v));
  const ease = typeof o.ease === 'number' ? o.ease : 0.22;
  function paint(i, alpha) { const p = im[i]; if (!p || !p.width) return; const W = canvas.width, H = canvas.height, s = Math[o.fit === 'contain' ? 'min' : 'max'](W / p.width, H / p.height), w = p.width * s, h = p.height * s, [px, py] = o.pos || [.5, .5]; ctx.globalAlpha = alpha; ctx.drawImage(p, (W - w) * px, (H - h) * py, w, h); }
  function draw() { if (!ready) return; const f = k * (N - 1), a = Math.min(N - 1, Math.floor(f)), t = f - a; ctx.globalAlpha = 1; ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (o.fit === 'contain') paint(Math.round(f), 1); else { paint(a, 1); if (t > .02 && a + 1 < N) paint(a + 1, t); } if (o.onChange) o.onChange(k); }
  function tick() { raf = 0; if (dead) return; const goal = clamp(to + held), d = goal - k; k = Math.abs(d) < .0008 || mq.matches ? goal : k + d * ease; draw(); if (k !== goal) raf = requestAnimationFrame(tick); }
  const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(tick); };
  function size() { const p = canvas.parentElement, d = Math.min(window.devicePixelRatio || 1, 2); const w = Math.round(p.clientWidth * d), h = Math.round(p.clientHeight * d); if (w && (w !== canvas.width || h !== canvas.height)) { canvas.width = w; canvas.height = h; draw(); } }
  const ro = new ResizeObserver(size); ro.observe(canvas.parentElement); size();
  function load() { o.frames.forEach((src, i) => { const p = new Image(); p.decoding = 'async'; p.onload = () => { im[i] = p; if (++loaded === N && !dead) { ready = true; size(); draw(); wake(); } }; p.src = src; }); }
  const io = new IntersectionObserver(e => { if (e.some(q => q.isIntersecting)) { io.disconnect(); if (!mq.matches) load(); } }, { rootMargin: '400px' }); io.observe(canvas.parentElement);
  const dn = e => { x0 = [e.clientX, held]; try { canvas.setPointerCapture(e.pointerId); } catch (x) { } }, mv = e => { if (!x0) return; held = Math.min(1 - to, Math.max(-to, x0[1] + (e.clientX - x0[0]) / canvas.clientWidth * -1.4)); wake(); }, up = () => { x0 = null; };
  if (o.drag) { canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab'; canvas.addEventListener('pointerdown', dn); canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); }
  return { to(v) { to = clamp(v); held = Math.min(1 - to, Math.max(-to, held)); wake(); }, get value() { return k; }, dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); canvas.removeEventListener('pointerdown', dn); canvas.removeEventListener('pointermove', mv); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); } };
}

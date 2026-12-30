// The home hero: a photograph whose lamp you can move, then a turn driven by scroll. Plain 2D canvas, no WebGL.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = t => t * t * (3 - 2 * t), out = t => 1 - Math.pow(1 - t, 3);
/** A page inside a very tall frame (a design board, a full-page capture) has no real scroll, so nothing is pinned there. */
export const canPin = () => window.innerHeight <= 1900 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** How far a tall section has travelled past its pinned child: 0 to 1. */
export const travel = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - window.innerHeight)); };

/**
 * @param {HTMLElement} root  tall section. Inside: [data-pinned] > [data-shot] > canvas, [data-dusk], [data-copy], [data-veil]
 * @param {{lamp: string[], dark: string, home: number, turn?: string[], pos?: [number, number], cut?: string, delay?: number}} o  `cut` is a cut-out of the shoes, drawn above [data-word] so the wordmark stands behind them. `delay` waits (seconds) for an intro overlay. `home` is the lamp frame that matches the still
 */
export function lampHero(root, o) {

  const $ = q => root.querySelector(q), canvas = $('[data-shot] canvas'), front = $('[data-front]'), fctx = front && front.getContext('2d'), word = $('[data-word]'), hold = o.cut ? .1 : 0, ctx = canvas.getContext('2d'), shot = $('[data-shot]'), dusk = $('[data-dusk]'), copy = $('[data-copy]'), veil = $('[data-veil]'), pos = o.pos || [.5, .5], pinned = canPin(), wide = !!(o.turn && o.turn.length);
  const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches; 
  let cut = null, dark = null, lamps = [], turns = [], lit = 0, at = 0, want = o.home, K = 0, goK = 0, t0 = 0, raf = 0, dead = false, ready = false, last = 0;
  const pic = src => new Promise(ok => { const p = new Image(); p.decoding = 'async'; p.onload = () => (p.decode ? p.decode() : Promise.resolve()).then(() => ok(p), () => ok(p)); p.onerror = () => ok(null); p.src = src; });
  const put = (p, a) => { if (!p || a <= .003) return; const W = canvas.width, H = canvas.height, s = Math.max(W / p.width, H / p.height), w = p.width * s, h = p.height * s; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(p, (W - w) * pos[0], (H - h) * pos[1], w, h); };
  const pair = (set, f) => { const i = Math.min(set.length - 1, Math.floor(f)), t = f - i; put(set[i], 1); put(set[i + 1], t); };
  function draw() {
    if (!ready) return; const turning = turns.length ? clamp((K - hold) / .05) : 0;
    if (turning < 1) pair(lamps, at);
    if (turning > 0) { if (turning < 1) put(turns[0], turning); else pair(turns, clamp((K - hold - .05) / (.95 - hold)) * (turns.length - 1)); }
    put(dark, 1 - lit); ctx.globalAlpha = 1;
    if (cut && K < hold + .02) { const W = front.width = canvas.width, H = front.height = canvas.height, s = Math.max(W / cut.width, H / cut.height), w = cut.width * s, h = cut.height * s; fctx.drawImage(cut, (W - w) * pos[0], (H - h) * pos[1], w, h); fctx.globalCompositeOperation = 'source-in'; fctx.drawImage(canvas, 0, 0); fctx.globalCompositeOperation = 'source-over'; }
  }
  function frame(now) {
    raf = 0; if (dead) return; const dt = Math.min(50, now - (last || now)); last = now; const e = 1 - Math.pow(.0022, dt / 1000); let busy = false;
    if (ready && lit < 1) { if (!t0) t0 = now + (o.delay || 0) * 1000; const t = clamp((now - t0) / 2800); lit = soft(clamp(t / .42)); at = out(t) * o.home; if (t < 1) busy = true; else { lit = 1; at = o.home; } }
    else { const g = wide && K > .02 ? o.home : want, d = g - at; if (Math.abs(d) > .004) { at += d * e * .8; busy = true; } else at = g; }
    const d = goK - K; if (Math.abs(d) > .0006) { K += d * e; busy = true; } else K = goK;
    if (pinned) {
      const c = clamp(K / .42); if (copy) { copy.style.opacity = String(1 - soft(c)); copy.style.transform = `translate3d(0,${(-72 * c).toFixed(1)}px,0)`; copy.style.visibility = c > .98 ? 'hidden' : ''; }
      if (veil) veil.style.opacity = String(1 - .75 * soft(c)); shot.style.transform = K ? `translate3d(0,${((wide ? 9 : 22) * soft(K)).toFixed(3)}%,0) scale(${(1 + (wide ? .22 : .3) * soft(K)).toFixed(4)})` : "";
      if (word) { const v = clamp(K / hold), g = v < 1 ? '' : 'hidden'; word.style.opacity = String(1 - soft(v)); word.style.transform = `translate3d(0,${(-9 * v).toFixed(2)}%,0)`; word.style.visibility = g; front.style.visibility = g; front.style.transform = shot.style.transform; }
    }
    draw(); if (busy) wake(); else last = 0;
  }
  const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
  function size() { const d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(shot.offsetWidth * d), h = Math.round(shot.offsetHeight * d); if (w && (w !== canvas.width || h !== canvas.height)) { canvas.width = w; canvas.height = h; draw(); } }
  function scroll() { /* scroll reading removed (lyzane-transitions removeFirst) */ }
  const move = e => { if (e.pointerType === 'touch' || !wide || quiet) return; const r = root.getBoundingClientRect(); want = clamp((e.clientX - r.left) / r.width * 1.1 - .05) * (o.lamp.length - 1); wake(); }, leave = () => { want = o.home; wake(); };

  // Mobile lamp control: device gyroscope (DeviceOrientation). Falls back gracefully when unavailable/denied.
  let gyroOn = false, gyroBase = null;
  const gyro = e => {
    if (quiet || !ready) return;
    const g = typeof e.gamma === 'number' ? e.gamma : null; // left/right tilt
    const b = typeof e.beta === 'number' ? e.beta : null;   // front/back tilt
    if (g == null && b == null) return;
    const portrait = window.innerHeight >= window.innerWidth;
    const raw = portrait ? g : b;
    if (raw == null) return;
    if (gyroBase == null) gyroBase = raw;
    const delta = clamp((raw - gyroBase) / 35, -1, 1); // ~35deg each side
    want = clamp((0.5 + delta * 0.55) * (o.lamp.length - 1), 0, o.lamp.length - 1);
    wake();
  };
  const startGyro = async () => {
    if (gyroOn || quiet || typeof window === 'undefined') return;
    const DOE = window.DeviceOrientationEvent;
    try {
      if (DOE && typeof DOE.requestPermission === 'function') {
        const res = await DOE.requestPermission();
        if (res !== 'granted') return;
      }
    } catch { return; }
    gyroOn = true;
    window.addEventListener('deviceorientation', gyro, true);
  };
  const onFirstTouch = () => { void startGyro(); };

  const ro = new ResizeObserver(size); ro.observe(shot); size();
  Promise.all([pic(o.dark), ...o.lamp.map(pic), o.cut ? pic(o.cut) : null]).then(p => {
    cut = p.pop(); if (dead || p.some(q => !q)) return; dark = p[0]; lamps = p.slice(1); ready = true; size();
    // Too late for the entrance: the still has already faded up by itself, so take over without going dark again.
    if (quiet || (dusk && Number(getComputedStyle(dusk).opacity) < .97)) { lit = 1; at = o.home; }
    draw(); if (dusk) { dusk.style.animation = 'none'; dusk.style.opacity = '0'; } scroll();
    if (wide && pinned) Promise.all(o.turn.map(pic)).then(q => { if (!dead && q.every(Boolean)) { turns = q; wake(); } });
    // Start gyro on mobile (non-wide) after images are ready; permission is requested on first touch when required.
    if (!wide && !quiet) {
      const DOE = window.DeviceOrientationEvent;
      if (DOE && typeof DOE.requestPermission !== 'function') {
        // Android / non-iOS: no gesture-gated permission needed
        startGyro();
      } else {
        root.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
        root.addEventListener('click', onFirstTouch, { once: true });
      }
    }
  });
  if (pinned) root.setAttribute('data-pin', '');
  root.addEventListener('pointermove', move); root.addEventListener('pointerleave', leave);
  return { dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); root.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', leave); root.removeEventListener('touchstart', onFirstTouch); root.removeEventListener('click', onFirstTouch); window.removeEventListener('deviceorientation', gyro, true); } };
}

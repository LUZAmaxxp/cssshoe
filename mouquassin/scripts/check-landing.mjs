// Checks New arrivals, Seven parts and Categories in a real browser. It answers the open points of the acceptance list.
// The products are only replaced inside this test browser. Nothing is written to the database.
//   npm i --no-save playwright && npx playwright install chromium
//   node scripts/check-landing.mjs http://localhost:3000
import fs from 'node:fs';
import { chromium } from 'playwright';

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, ''), OUT = process.argv[3] ?? 'check-landing';
fs.mkdirSync(OUT, { recursive: true });
const rows = [], add = (name, ok, info = '') => { rows.push([ok, name, info]); console.log(`${ok === null ? 'LOOK' : ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  | ' + info : ''}`); };
const STOPS = { arrivals: 3.45, parts: 5.7 + 4.2 * 0.29, categories: 14.85 }, ROOT = { arrivals: '.lza', parts: '.lzp', categories: '.lzc' };
const DESKTOP = { width: 1440, height: 900 }, SIZES = [[1920, 900], [1440, 900], [1280, 680], [1024, 768], [390, 844], [364, 815], [360, 640]];
const browser = await chromium.launch();

const real = await fetch(`${BASE}/api/products?sort=newest&limit=5&hideOos=1`).then((r) => r.json()).then((d) => d.products ?? []).catch(() => []);
if (!real.length) { console.log('No product came back from /api/products. Is the site running at ' + BASE + ' ?'); process.exit(1); }
// The featured pair of the admin is always shown first, also when it is not the newest one
const home = await (await browser.newContext()).newPage(); await home.goto(BASE, { waitUntil: 'load' }); await home.waitForSelector('.lza-name a', { state: 'attached', timeout: 20000 });
const slug = await home.evaluate(() => document.querySelector('.lza-name a').getAttribute('href').split('/').pop()); await home.context().close();
const known = real.find((p) => p.slug === slug || p._id === slug), first = known ?? real[0], extra = known ? 0 : 1;
const photo = first.coverImage || first.images?.[0];
const fake = (n, more = {}) => ({ _id: 'test-' + n, slug: 'test-' + n, name: `LYZANE TEST ${n} - BROWN`, price: 100 * n, coverImage: photo, images: [photo], sizes: ['40', '41', '42'], stock: { 40: 1, 41: 0, 42: 2 }, ...more });

async function open({ size = DESKTOP, products, media, reduced = false, at } = {}) {
  const context = await browser.newContext({ viewport: size, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  await page.addInitScript(() => { const calls = []; const f = (...a) => { calls.push(a); }; f.loaded = true; f.version = '2.0'; f.queue = []; f.push = f; window.fbq = f; window._fbq = f; window.__pixel = calls; });
  if (products) await page.route('**/api/products**', (r) => r.fulfill({ json: { products } }));
  if (media) await page.route('**/api/landing-media**', (r) => r.fulfill({ json: { media } }));
  await page.goto(BASE, { waitUntil: 'load' });
  if (at !== undefined) { await jump(page, at); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500); }
  return { page, errors, close: () => context.close() };
}
const jump = (page, screens) => page.evaluate((s) => scrollTo({ top: s * document.querySelector('.hs-stage').clientHeight, behavior: 'instant' }), screens);

// 1. Nothing is cut or covered, with the header showing
for (const [width, height] of SIZES) for (const id of Object.keys(STOPS)) {
  const { page, errors, close } = await open({ size: { width, height }, at: STOPS[id] });
  await page.mouse.move(width / 2, height / 2); await page.mouse.wheel(0, 60); await page.waitForTimeout(150); await page.mouse.wheel(0, -60); await page.waitForTimeout(1300);
  const r = await page.evaluate((root) => {
    const s = document.querySelector(root), bar = document.querySelector('.hs-buy').getBoundingClientRect().top;
    let head = 0; for (const e of document.querySelectorAll('body *')) { if (e.closest('.hs-track,.hs-buy')) continue; const c = getComputedStyle(e); if (c.position !== 'fixed' && c.position !== 'sticky') continue; const b = e.getBoundingClientRect(); if (b.width > innerWidth * 0.5 && b.top < 40 && b.bottom < 160 && b.bottom > head && c.visibility !== 'hidden' && +c.opacity > 0.1) head = b.bottom; }
    const bad = [...s.querySelectorAll('h2,h3,p,a,button')].filter((e) => { const b = e.getBoundingClientRect(), c = getComputedStyle(e); return b.width > 3 && c.visibility !== 'hidden' && e.innerText?.trim() && (b.bottom > bar + 1 || b.top < head - 1 || b.left < -1 || b.right > innerWidth + 1); }).map((e) => e.innerText.trim().split('\n')[0].slice(0, 30));
    return { head: Math.round(head), top: getComputedStyle(document.documentElement).getPropertyValue('--hs-top'), bad, side: document.documentElement.scrollWidth - innerWidth };
  }, ROOT[id]);
  await page.screenshot({ path: `${OUT}/${id}-${width}x${height}.png` });
  add(`${id} ${width}x${height}: nothing is cut or covered`, !r.bad.length && r.side <= 0 && !errors.length, `header ends at ${r.head}px, room kept ${r.top.trim()}${r.bad.length ? ', covered: ' + r.bad.join(', ') : ''}${errors.length ? ', ' + errors[0] : ''}`);
  await close();
}

// 2. New arrivals with other products
const section = (page) => page.evaluate(() => ({ name: document.querySelector('.lza-name h3')?.innerText, sizes: [...document.querySelectorAll('.lza-sizes button')].map((b) => b.innerText), on: document.querySelector('.lza-sizes [aria-pressed=true]')?.innerText ?? null, small: document.querySelectorAll('.lza-thumbs button').length, bar: document.querySelector('.hs-buy').innerText.replace(/\s+/g, ' ').trim() }));
const cases = {
  'one product': { products: [first] },
  'one product with one photo': { products: [{ ...first, coverImage: photo, images: [photo] }], media: {}, small: 0 },
  'two products': { products: [first, fake(2)], small: 2 },
  'five products': { products: [first, fake(2), fake(3), fake(4), fake(5)], small: 5 },
  'a product with colours': { products: [first, fake(2, { colors: [{ sizes: ['40'] }] })], small: 2, colours: true },
  'empty product list': { products: [] },
};
for (const [name, c] of Object.entries(cases)) {
  const { page, errors, close } = await open({ products: c.products, media: c.media, at: STOPS.arrivals });
  const a = await section(page); let ok = !!(await page.locator('.lza-top h2').count()) && !errors.length && (c.small === undefined || a.small === (c.small && Math.min(5, c.small + extra)) || (extra && !c.small)), info = `shown first: ${a.name}, small pictures: ${a.small}`;
  if (c.products.length > 1) {
    await page.locator('.lza-thumbs button').nth(1).click(); await page.waitForTimeout(300); const b = await section(page);
    ok &&= b.name !== a.name && b.bar.toLowerCase().includes(b.name.toLowerCase()) && (c.colours ? !b.sizes.length : b.sizes.join() === '40,42');
    info += `; second picture: ${b.name}, sizes ${b.sizes.join(' ') || 'none, link instead'}, bar: ${b.bar}`;
  }
  await page.screenshot({ path: `${OUT}/case-${name.replaceAll(' ', '-')}.png` }); add(`New arrivals, ${name}`, ok, info); await close();
}

// 3. Size, bar and Meta AddToCart
{
  const { page, close } = await open({ at: STOPS.arrivals });
  const size = page.locator('.lza-sizes button').first(); if (await size.count()) {
    const v = await size.innerText(); await size.click(); await page.waitForTimeout(300); const s = await section(page);
    add('A size picked in the section is in the bar', s.on === v && s.bar.includes(v), s.bar);
    const button = page.locator('.hs-buy button').filter({ hasText: v }).first(); if (await button.count()) await button.click(); await page.waitForTimeout(1200);
    const n = await page.evaluate(() => window.__pixel.filter((a) => a.includes('AddToCart')).length);
    add('Meta AddToCart is sent once', n === 0 ? null : n === 1, n === 0 ? 'no call seen. The pixel is probably off without its id or without cookie consent: test it once on the live site with Meta Pixel Helper' : `${n} call(s)`);
  } else add('A size picked in the section is in the bar', false, 'no sizes shown for the first product'); await close();
}

// 4. Keyboard only
for (const id of Object.keys(STOPS)) {
  const { page, close } = await open({ at: STOPS[id], ...(id === 'arrivals' ? { products: cases['five products'].products } : {}) });
  await page.evaluate((root) => { const h = document.querySelector(root + ' h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); }, ROOT[id]);
  const want = await page.evaluate((root) => { const l = [...document.querySelectorAll(root + ' a,' + root + ' button')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); l.forEach((e, i) => { e.dataset.k = i; }); return l.map((e) => (e.innerText || e.getAttribute('aria-label') || '?').trim().split('\n')[0]); }, ROOT[id]);
  const got = new Set(), noRing = [];
  for (let i = 0; i < want.length + 6; i++) { await page.keyboard.press('Tab'); await page.waitForTimeout(260); const f = await page.evaluate(() => { const e = document.activeElement, c = getComputedStyle(e); return { k: e?.dataset?.k, ring: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 1 }; }); if (f.k !== undefined) { got.add(+f.k); if (!f.ring) noRing.push(want[f.k]); } }
  const missed = want.filter((_, i) => !got.has(i)); add(`${id}: keyboard reaches everything, with a visible ring`, !missed.length && !noRing.length, `${got.size} of ${want.length}${missed.length ? ', missed: ' + missed.join(', ') : ''}${noRing.length ? ', no ring: ' + noRing.join(', ') : ''}`);
  await close();
}

// 5. Reduced motion
{
  const { page, close } = await open({ reduced: true }); await page.waitForTimeout(800);
  const r = await page.evaluate(() => ['.lza', '.lzp', '.lzc'].map((q) => { const e = document.querySelector(q), b = e.getBoundingClientRect(); return { top: b.top + scrollY, h: b.height, ok: getComputedStyle(e.closest('.hs-section')).visibility === 'visible' }; }));
  add('Reduced motion: normal page, all three sections visible', r.every((x) => x.ok && x.h > 300) && r[0].top + r[0].h <= r[1].top + 1 && r[1].top + r[1].h <= r[2].top + 1 && (await page.evaluate(() => getComputedStyle(document.querySelector('.hs-stage')).position)) !== 'sticky');
  await page.screenshot({ path: `${OUT}/reduced-motion.png`, fullPage: true }); await close();
}

// 6. Scroll from New arrivals to Craft and back
{
  const { page, errors, close } = await open({ at: 3.45 }); const tool = await (await browser.newContext()).newPage();
  const small = async () => { const b = (await page.screenshot({ type: 'jpeg', quality: 50 })).toString('base64'); return tool.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/jpeg;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = 48; c.height = 30; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 48, 30); return [...x.getImageData(0, 0, 48, 30).data].filter((_, n) => n % 4 !== 3); }, b); };
  const diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
  await page.evaluate(() => dispatchEvent(new Event('touchstart'))); // a finger on the glass: the page does not glide to the next section
  const steps = []; for (let s = 3.45; s <= 17.3; s += 0.15) steps.push(+s.toFixed(2));
  const run = async (list) => { const out = {}; for (const s of list) { await jump(page, s); await page.waitForTimeout(620); out[s] = await small(); if (s === 4.35) { out.start = await page.evaluate(() => { const p = document.querySelector('.lza-photo').getBoundingClientRect(), sec = document.querySelector('[data-scroll-section=parts]'), m = /path\((?:[a-z]+,\s*)?["'](.+?)["']\)/.exec(getComputedStyle(sec).clipPath); if (!m) return null; const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), q = document.createElementNS('http://www.w3.org/2000/svg', 'path'); q.setAttribute('d', m[1]); g.append(q); document.body.append(g); const b = q.getBBox(); g.remove(); return { cx: b.x + b.width / 2, cy: b.y + b.height / 2, p: [p.left, p.top, p.right, p.bottom] }; }); } if ([4.35, 4.95, 5.25, 10.5, 13.2, 15.9, 16.5].includes(s)) await page.screenshot({ path: `${OUT}/scroll-${s}.png` }); } return out; };
  const down = await run(steps), up = await run([...steps].reverse());
  const flash = steps.filter((s, i) => i && i < steps.length - 1 && diff(down[s], down[steps[i - 1]]) > 45 && diff(down[s], down[steps[i + 1]]) > 45 && diff(down[steps[i - 1]], down[steps[i + 1]]) < 15);
  const other = steps.filter((s) => diff(down[s], up[s]) > 12);
  add('Scroll to Craft: no frame flashes', !flash.length && !errors.length, flash.length ? 'at screens ' + flash.join(', ') : `${steps.length} positions`);
  add('Scroll back: the same pictures in reverse', !other.length, other.length ? 'different at screens ' + other.join(', ') : `${steps.length} positions`);
  const o = down.start; add('The leather outline starts on the photo', o ? o.cx > o.p[0] && o.cx < o.p[2] && o.cy > o.p[1] && o.cy < o.p[3] : null, o ? `centre ${Math.round(o.cx)}, ${Math.round(o.cy)}` : 'open scroll-4.35.png and look');
  await close();
}
await browser.close();
const bad = rows.filter((r) => r[0] === false).length, look = rows.filter((r) => r[0] === null).length;
console.log(`\n${rows.length - bad - look} passed, ${bad} failed, ${look} to look at by hand. Pictures: ${OUT}/`); process.exit(bad ? 1 : 0);

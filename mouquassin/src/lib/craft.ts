/** Everything the Craft page knows about a design. No React, no three.js: safe on the server. */
export type Finish = 'calf' | 'suede' | 'patent';
export type Panel = [hex: string, finish: Finish];
export type ShoeModel = 'derby' | 'moccasin';
export type PartId = 'vamp' | 'cap' | 'quarter' | 'apron' | 'strap' | 'thread' | 'lace' | 'edge' | 'lining' | 'initials';
export type PanelId = 'vamp' | 'cap' | 'quarter' | 'apron' | 'strap';
export type TintId = 'thread' | 'lace' | 'edge' | 'lining';

export type Design = {
  model: ShoeModel;
  /** derby: toe cap or plain toe. moccasin: penny strap ('cap') or plain apron. */
  toe: 'cap' | 'plain';
  vamp: Panel; cap: Panel; quarter: Panel; apron: Panel; strap: Panel;
  thread: string; lace: string; lining: string; edge: string;
  initials: string;
  foil: string;
};

export type Swatch = { id: string; hex: string };

// OWNER: keep only what the workshop can really make. The page, the ticket and
// the WhatsApp message all read these lists.
export const LEATHERS: Swatch[] = [
  { id: 'black', hex: '#100f0f' }, { id: 'espresso', hex: '#2f1c12' }, { id: 'chestnut', hex: '#4f2912' }, { id: 'cognac', hex: '#7a4420' }, { id: 'tobacco', hex: '#8a6240' },
  { id: 'oxblood', hex: '#5a1f27' }, { id: 'midnight', hex: '#1a2233' }, { id: 'olive', hex: '#3b3f2a' }, { id: 'stone', hex: '#a39a88' }, { id: 'cream', hex: '#e6dcc8' },
];
export const TINTS: Record<TintId, Swatch[]> = {
  thread: [{ id: 'black', hex: '#1d1a16' }, { id: 'brown', hex: '#3a2114' }, { id: 'brass', hex: '#c9a876' }, { id: 'flax', hex: '#e2cfa8' }, { id: 'white', hex: '#f4f0e8' }, { id: 'oxblood', hex: '#6d2630' }, { id: 'midnight', hex: '#1a2233' }, { id: 'olive', hex: '#4d5236' }],
  lace: [{ id: 'black', hex: '#12100e' }, { id: 'brown', hex: '#3a2114' }, { id: 'tan', hex: '#8a6240' }, { id: 'flax', hex: '#d8c6a0' }, { id: 'oxblood', hex: '#5a1f27' }, { id: 'midnight', hex: '#1a2233' }],
  edge: [{ id: 'black', hex: '#15110d' }, { id: 'darkBrown', hex: '#2a1710' }, { id: 'chestnut', hex: '#5a3218' }, { id: 'natural', hex: '#a87848' }],
  lining: [{ id: 'natural', hex: '#b98d5e' }, { id: 'sand', hex: '#cdb792' }, { id: 'oxblood', hex: '#6a2a31' }, { id: 'black', hex: '#1c1917' }, { id: 'olive', hex: '#5b5f41' }],
};
export const FOILS: Swatch[] = [{ id: 'gold', hex: '#c9a876' }, { id: 'silver', hex: '#d5d3cf' }, { id: 'blind', hex: '#1a1613' }];
export const FINISHES: Finish[] = ['calf', 'suede', 'patent'];
export const SIZES = [40, 41, 42, 43] as const;
export const PANELS: PanelId[] = ['vamp', 'cap', 'quarter', 'apron', 'strap'];
const TINT_IDS: TintId[] = ['thread', 'lace', 'edge', 'lining'];

const every = (hex: string, finish: Finish = 'calf') => Object.fromEntries(PANELS.map((k) => [k, [hex, finish]])) as Record<PanelId, Panel>;

export const DEFAULT_DESIGN: Design = { model: 'derby', toe: 'cap', ...every('#100f0f'), thread: '#1d1a16', lace: '#12100e', lining: '#b98d5e', edge: '#15110d', initials: '', foil: '#c9a876' };
export const COGNAC: Design = { ...DEFAULT_DESIGN, ...every('#7a4420'), cap: ['#4f2912', 'calf'], thread: '#e2cfa8', lace: '#3a2114', edge: '#a87848' };

export const isPanel = (p: PartId): p is PanelId => (PANELS as string[]).includes(p);

/** The parts that exist on this shape, in display order. */
export function partsOf(d: Design): PartId[] {
  return d.model === 'derby'
    ? ['vamp', ...(d.toe === 'cap' ? (['cap'] as PartId[]) : []), 'quarter', 'thread', 'lace', 'edge', 'lining', 'initials']
    : ['vamp', 'apron', 'strap', 'thread', 'edge', 'lining', 'initials'];
}

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function nearest(list: Swatch[], hex: unknown): Swatch {
  if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) return list[0];
  const a = rgb(hex);
  const score = (s: Swatch) => rgb(s.hex).reduce((t, v, i) => t + (v - a[i]) ** 2, 0);
  return list.reduce((best, s) => (score(s) < score(best) ? s : best));
}
export const cleanInitials = (v: unknown) => (typeof v === 'string' ? v.replace(/[^\p{L}]/gu, '').slice(0, 3).toUpperCase() : '');

/** Turns any input (a product's base, a shared link, old storage) into a design the workshop offers. */
export function toDesign(raw: unknown): Design {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Design = { ...DEFAULT_DESIGN, model: r.model === 'moccasin' ? 'moccasin' : 'derby', toe: r.toe === 'plain' ? 'plain' : 'cap', initials: cleanInitials(r.initials), foil: nearest(FOILS, r.foil).hex };
  for (const k of PANELS) {
    const v = Array.isArray(r[k]) ? (r[k] as unknown[]) : [];
    out[k] = [nearest(LEATHERS, v[0]).hex, FINISHES.includes(v[1] as Finish) ? (v[1] as Finish) : 'calf'];
  }
  for (const k of TINT_IDS) out[k] = typeof r[k] === 'string' ? nearest(TINTS[k], r[k]).hex : DEFAULT_DESIGN[k];
  return out;
}

/**
 * Design <-> URL, so a client can share a pair and the workshop can open it in 3D.
 * Reads like `derby.cap.cognac-calf.chestnut-calf...`: ids, not positions, so the swatch
 * lists can be reordered or trimmed without breaking old links (a removed id falls back).
 */
export function encodeDesign(d: Design): string {
  return [
    d.model, d.toe,
    ...PANELS.map((k) => `${nearest(LEATHERS, d[k][0]).id}-${d[k][1]}`),
    ...TINT_IDS.map((k) => nearest(TINTS[k], d[k]).id),
    nearest(FOILS, d.foil).id,
    ...(d.initials ? [encodeURIComponent(d.initials)] : []),
  ].join('.');
}
export function decodeDesign(param: string | null | undefined): Design | null {
  if (!param || param.length > 400) return null;
  const v = param.split('.');
  const min = 3 + PANELS.length + TINT_IDS.length;
  if (v.length < min || v.length > min + 1 || !['derby', 'moccasin'].includes(v[0])) return null;
  const hexOf = (list: Swatch[], id: string) => list.find((x) => x.id === id)?.hex;
  const raw: Record<string, unknown> = { model: v[0], toe: v[1], foil: hexOf(FOILS, v[min - 1]), initials: safeDecode(v[min] ?? '') };
  PANELS.forEach((k, i) => { const [id, finish] = v[2 + i].split('-'); raw[k] = [hexOf(LEATHERS, id), finish]; });
  TINT_IDS.forEach((k, i) => { raw[k] = hexOf(TINTS[k], v[2 + PANELS.length + i]); });
  return toDesign(raw);
}
const safeDecode = (s: string) => { try { return decodeURIComponent(s); } catch { return ''; } };

/* ---- wording: every string comes from locales/craft.<locale>.json ---- */
export type CraftStrings = typeof import('../locales/craft.en.json');
export type TicketRow = { key: string; label: string; value: string; hex?: string };

export function partLabel(d: Design, p: PartId, s: CraftStrings): string {
  if (p === 'vamp' && d.model === 'moccasin') return s.parts.body;
  if (p === 'strap' && d.toe === 'plain') return s.parts.collar;
  return s.parts[p];
}
export function partValue(d: Design, p: PartId, s: CraftStrings): string {
  const colour = (id: string) => s.colours[id as keyof CraftStrings['colours']];
  if (p === 'initials') return d.initials ? `${d.initials}, ${s.foils[nearest(FOILS, d.foil).id as keyof CraftStrings['foils']]}` : s.none;
  if (isPanel(p)) return `${colour(nearest(LEATHERS, d[p][0]).id)}, ${s.finishes[d[p][1]]}`;
  return colour(nearest(TINTS[p], d[p]).id);
}
export const shapeLabel = (d: Design, s: CraftStrings) => `${s.models[d.model]}, ${s.shapes[d.model][d.toe]}`;

export function ticket(d: Design, size: number | null, s: CraftStrings): TicketRow[] {
  return [
    { key: 'shape', label: s.shape, value: shapeLabel(d, s) },
    ...partsOf(d).map((p) => ({ key: p, label: partLabel(d, p, s), value: partValue(d, p, s), hex: p === 'initials' ? undefined : isPanel(p) ? d[p][0] : d[p] })),
    { key: 'size', label: s.size, value: size ? String(size) : s.sizeNone },
  ];
}
export function craftWhatsAppUrl(o: { number: string; design: Design; size: number | null; strings: CraftStrings; origin: string; from?: string }) {
  const link = `${o.origin}/craft?design=${encodeDesign(o.design)}`;
  const lines = [o.strings.message.hello, '', ...ticket(o.design, o.size, o.strings).map((r) => `${r.label}: ${r.value}`), ...(o.from ? [`${o.strings.message.from}: ${o.from}`] : []), '', o.strings.message.ask, '', `${o.strings.message.open}: ${link}`];
  return `https://wa.me/${o.number.replace(/\D/g, '')}?text=${encodeURIComponent(lines.join('\n'))}`;
}

/** Link target for "Change the leather" on a customisable product. Works in server components. */
export const craftHref = (design: Design, slug?: string) => `/craft?design=${encodeDesign(design)}${slug ? `&from=${encodeURIComponent(slug)}` : ''}`;

/** The made-to-order designs on Home and Collection. Names and descriptions belong in the locale files. */
export const READY_DESIGNS: { id: string; image: string; design: Design }[] = [
  { id: 'cognac', image: '/shoe3d/cognac.webp', design: COGNAC },
  { id: 'oxblood', image: '/shoe3d/oxblood.webp', design: toDesign({ model: 'moccasin', ...every('#5a1f27'), thread: '#1d1a16', edge: '#2a1710' }) },
  { id: 'tobacco', image: '/shoe3d/tobacco.webp', design: toDesign({ model: 'moccasin', ...every('#8a6240', 'suede'), strap: ['#4f2912', 'calf'], thread: '#e2cfa8', edge: '#a87848', lining: '#cdb792' }) },
  { id: 'twoTone', image: '/shoe3d/two-tone.webp', design: toDesign({ ...every('#e6dcc8'), cap: ['#100f0f', 'patent'], quarter: ['#100f0f', 'patent'], thread: '#c9a876' }) },
  { id: 'midnight', image: '/shoe3d/midnight.webp', design: toDesign({ toe: 'plain', ...every('#1a2233', 'patent'), thread: '#1a2233', lace: '#1a2233' }) },
];

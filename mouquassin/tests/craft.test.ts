// Run: npx tsx --test tests/craft.test.ts   (no browser needed)
import test from 'node:test';
import assert from 'node:assert/strict';
import { COGNAC, DEFAULT_DESIGN, LEATHERS, READY_DESIGNS, craftWhatsAppUrl, decodeDesign, encodeDesign, partsOf, ticket, toDesign } from '../src/lib/craft';
import { craftLinkFor } from '../src/lib/product-craft';
import en from '../src/locales/craft.en.json';
import fr from '../src/locales/craft.fr.json';
import ar from '../src/locales/craft.ar.json';

const keys = (o: unknown, p = ''): string[] => Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => (typeof v === 'object' && v !== null ? keys(v, `${p}${k}.`) : [`${p}${k}`])).sort();

test('all languages have the same keys', () => { assert.deepEqual(keys(fr), keys(en)); assert.deepEqual(keys(ar), keys(en)); });
test('a design survives the URL', () => { const d = { ...COGNAC, initials: 'ÉBع' }; assert.deepEqual(decodeDesign(encodeDesign(d)), d); assert.deepEqual(decodeDesign(decodeURIComponent(encodeDesign(d))), d); });
test('links keep working after a swatch is removed', () => { const d = decodeDesign(encodeDesign(COGNAC).replace('chestnut-calf', 'gone-calf'))!; assert.equal(d.cap[0], LEATHERS[0].hex); assert.equal(d.vamp[0], COGNAC.vamp[0]); });
test('bad links are harmless', () => {
  for (const x of ['', '{', 'null', '[]', '5', '%', 'x'.repeat(3000), 'boot.cap', 'derby.cap']) assert.equal(decodeDesign(x), null);
  const d = toDesign({ model: 'boot', vamp: ['javascript:alert(1)', 'x'], thread: 'url(x)', initials: '<b>1' });
  assert.equal(d.model, 'derby'); assert.equal(d.vamp[0], LEATHERS[0].hex); assert.equal(d.initials, 'B');
});
test('no row of the ticket is ever blank, in any language', () => {
  for (const s of [en, fr, ar]) for (const model of ['derby', 'moccasin'] as const) for (const toe of ['cap', 'plain'] as const) for (const l of LEATHERS)
    for (const r of ticket({ ...DEFAULT_DESIGN, model, toe, vamp: [l.hex, 'suede'] }, 42, s)) assert.ok(r.label && r.value && !/undefined/.test(r.label + r.value), JSON.stringify(r));
});
test('parts follow the shape', () => { assert.ok(!partsOf({ ...COGNAC, toe: 'plain' }).includes('cap')); assert.ok(!partsOf({ ...COGNAC, model: 'moccasin' }).includes('lace')); });
test('the WhatsApp message holds the ticket and a link that reopens the design', () => {
  const u = new URL(craftWhatsAppUrl({ number: '+212 687-028264', design: COGNAC, size: 42, strings: en, origin: 'https://lyzane.ma' }));
  assert.equal(u.pathname, '/212687028264'); const t = u.searchParams.get('text')!; assert.match(t, /EU size: 42/);
  const link = new URL(t.match(/https:\S+/)![0]); assert.deepEqual(decodeDesign(link.searchParams.get('design')), COGNAC);
});
test('a product without craftBase gets no button', () => {
  assert.equal(craftLinkFor({ slug: 'a' }), null); assert.equal(craftLinkFor({ slug: 'a', craftBase: null }), null); assert.equal(craftLinkFor({ slug: 'a', craftBase: { model: 'boot' } }), null);
  assert.match(craftLinkFor({ slug: 'a', craftBase: COGNAC })!, /^\/craft\?design=.+&from=a$/);
});
test('ready designs survive the URL', () => { for (const r of READY_DESIGNS) assert.deepEqual(decodeDesign(encodeDesign(r.design)), r.design); });

import { z } from 'zod';
import { craftHref, toDesign, type Design } from './craft';

/**
 * Optional field on a product: `craftBase`.
 * Missing or null = photos only. Nothing about 3D is shown, and nothing looks missing.
 * Set = the product page shows "Change the leather", which opens Craft on this design.
 */
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const panel = z.tuple([hex, z.enum(['calf', 'suede', 'patent'])]);
export const craftBaseSchema = z
  .object({
    model: z.enum(['derby', 'moccasin']),
    toe: z.enum(['cap', 'plain']),
    vamp: panel, cap: panel, quarter: panel, apron: panel, strap: panel,
    thread: hex, lace: hex, lining: hex, edge: hex,
  })
  .nullish();

export const normaliseCraftBase = (raw: unknown): Design | null => (craftBaseSchema.safeParse(raw).success && raw ? { ...toDesign(raw), initials: '' } : null);

/** null when the product cannot be customised: render no button. */
export function craftLinkFor(p: { slug?: string | null; craftBase?: unknown }): string | null {
  const base = normaliseCraftBase(p.craftBase);
  return base ? craftHref(base, p.slug ?? undefined) : null;
}

/** Photos the admin must supply before a shoe can be published. */
export const REQUIRED_SHOTS = ['side', 'front', 'top', 'back'] as const;

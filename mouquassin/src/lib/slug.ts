import Product from "@/models/Product";

/** URL-safe slug from a product name. May be empty for non-Latin names. */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** Unique slug for a product name; appends -2, -3, … on collision. */
export async function generateUniqueSlug(
  name: string,
  excludeId?: string
): Promise<string> {
  const base = slugify(name) || `product-${Date.now().toString(36)}`;
  let candidate = base;

  for (let i = 2; i < 50; i++) {
    const existing = await Product.findOne({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
      .select("_id")
      .lean();
    if (!existing) return candidate;
    candidate = `${base}-${i}`;
  }

  return `${base}-${Date.now().toString(36)}`;
}

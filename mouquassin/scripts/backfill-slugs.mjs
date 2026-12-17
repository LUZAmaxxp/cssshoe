/**
 * Backfills a unique slug for every product that lacks one.
 * Usage: node scripts/backfill-slugs.mjs   (or: npm run db:backfill-slugs)
 */
import "dotenv/config";
import mongoose from "mongoose";

function slugify(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set");
  process.exit(1);
}

await mongoose.connect(uri);
const products = mongoose.connection.db.collection("products");

const missing = await products
  .find({ $or: [{ slug: { $exists: false } }, { slug: null }] })
  .project({ name: 1 })
  .toArray();

console.log(`Products missing a slug: ${missing.length}`);

for (const p of missing) {
  const base = slugify(p.name) || `product-${Date.now().toString(36)}`;
  let candidate = base;
  for (let i = 2; i < 50; i++) {
    const clash = await products.findOne({ slug: candidate }, { projection: { _id: 1 } });
    if (!clash) break;
    candidate = `${base}-${i}`;
  }
  await products.updateOne({ _id: p._id }, { $set: { slug: candidate } });
  console.log(`  ${p.name} -> ${candidate}`);
}

await mongoose.disconnect();
console.log("Done.");

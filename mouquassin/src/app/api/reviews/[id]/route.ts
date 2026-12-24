import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import Review from "@/models/Review";
import Product from "@/models/Product";
import { invalidate, invalidateProductReviews } from "@/lib/cache";
import { requireAdmin } from "@/lib/api-auth";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard) return guard;
  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id))
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const body = await request.json().catch(() => ({}));
  const hasStatus = body?.status !== undefined;
  const hasFeatured = body?.featured !== undefined;
  const hasReply = body?.reply !== undefined;
  if (!hasStatus && !hasFeatured && !hasReply) {
    return NextResponse.json({ error: "No changes provided" }, { status: 400 });
  }

  await connectToDatabase();
  const existing = await Review.findById(id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updateSet: Record<string, unknown> = {};
  const updateUnset: Record<string, 1> = {};
  let nextStatus = existing.status;

  if (hasStatus) {
    const status = String(body.status || "");
    if (!["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    nextStatus = status as typeof existing.status;
    updateSet.status = nextStatus;
    // Keeping "featured" only makes sense for approved reviews.
    if (nextStatus !== "approved" && existing.featured) {
      updateSet.featured = false;
    }
  }

  if (hasFeatured) {
    if (typeof body.featured !== "boolean") {
      return NextResponse.json({ error: "Featured must be a boolean" }, { status: 400 });
    }
    if (body.featured && nextStatus !== "approved") {
      return NextResponse.json({ error: "Only approved reviews can be featured" }, { status: 400 });
    }
    updateSet.featured = body.featured;
  }

  if (hasReply) {
    if (typeof body.reply !== "string") {
      return NextResponse.json({ error: "Reply must be text" }, { status: 400 });
    }
    const replyText = body.reply.trim();
    if (replyText.length > 400) {
      return NextResponse.json({ error: "Reply must be 400 characters or fewer" }, { status: 400 });
    }
    if (replyText) {
      updateSet.reply = { text: replyText, createdAt: new Date() };
    } else {
      updateUnset.reply = 1;
    }
  }

  // At most one featured review per product: feature wins, others are unset.
  if (hasFeatured && body.featured === true) {
    await Review.updateMany(
      { productId: existing.productId, _id: { $ne: existing._id }, featured: true },
      { $set: { featured: false } }
    );
  }

  const update: Record<string, unknown> = {};
  if (Object.keys(updateSet).length > 0) update.$set = updateSet;
  if (Object.keys(updateUnset).length > 0) update.$unset = updateUnset;

  const review = await Review.findByIdAndUpdate(id, update, { new: true }).lean();
  if (!review) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Drop cached product/review data and the product page so edits show immediately.
  invalidate("products:");
  invalidateProductReviews(review.productId);
  revalidatePath("/shop");
  if (mongoose.Types.ObjectId.isValid(review.productId)) {
    const product = await Product.findById(review.productId).select("slug").lean();
    if (product) revalidatePath(`/shop/${product.slug || String(product._id)}`);
  }
  revalidatePath(`/shop/${review.productId}`);

  return NextResponse.json({
    ok: true,
    review: {
      _id: String(review._id),
      status: review.status,
      featured: Boolean(review.featured),
      reply: review.reply?.text || "",
    },
  });
}

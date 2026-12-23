import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import Review from "@/models/Review";
import Product from "@/models/Product";
import { invalidate } from "@/lib/cache";
import { requireAdmin } from "@/lib/api-auth";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard) return guard;
  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const body = await request.json().catch(() => ({}));
  const status = String(body?.status || "");
  if (!["pending", "approved", "rejected"].includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  await connectToDatabase();
  const review = await Review.findByIdAndUpdate(id, { status }, { new: true }).lean();
  if (!review) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Drop cached product/review data and the product page so approved reviews show immediately.
  invalidate("products:");
  revalidatePath("/shop");
  if (mongoose.Types.ObjectId.isValid(review.productId)) {
    const product = await Product.findById(review.productId).select("slug").lean();
    if (product) revalidatePath(`/shop/${product.slug || String(product._id)}`);
  }
  revalidatePath(`/shop/${review.productId}`);

  return NextResponse.json({ ok: true, review: { _id: String(review._id), status: review.status } });
}

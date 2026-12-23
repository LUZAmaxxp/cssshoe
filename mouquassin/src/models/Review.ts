import mongoose, { Schema, Document, Model } from "mongoose";

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface IReview extends Document {
  productId: string;
  orderId: string;
  customerName: string;
  city?: string;
  rating: number;
  text: string;
  status: ReviewStatus;
  verifiedPurchase: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    productId: { type: String, required: true, index: true },
    orderId: { type: String, required: true },
    customerName: { type: String, required: true, maxlength: 80 },
    city: { type: String, maxlength: 80 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true, maxlength: 1200 },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
    verifiedPurchase: { type: Boolean, default: true },
  },
  { timestamps: true }
);

reviewSchema.index({ productId: 1, status: 1, createdAt: -1 });
reviewSchema.index({ orderId: 1, productId: 1 }, { unique: true });

const Review: Model<IReview> =
  mongoose.models.Review || mongoose.model<IReview>("Review", reviewSchema);

export default Review;

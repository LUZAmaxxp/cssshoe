import mongoose, { Schema, Document, Model } from "mongoose";

export type EventType =
  | "product_view"
  | "wishlist_add"
  | "order_placed"
  | "page_view"
  | "page_duration"
  /** @deprecated legacy name for order_placed — still accepted for old docs. */
  | "whatsapp_redirect";

export interface IAnalyticsEvent extends Document {
  type: EventType;
  productId?: string;
  meta?: Record<string, unknown>;
  createdAt: Date;
}

const analyticsEventSchema = new Schema<IAnalyticsEvent>(
  {
    type: {
      type: String,
      enum: ["product_view", "wishlist_add", "order_placed", "page_view", "page_duration", "whatsapp_redirect"],
      required: true,
    },
    productId: { type: String },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

analyticsEventSchema.index({ type: 1, createdAt: -1 });
analyticsEventSchema.index({ type: 1, "meta.path": 1, createdAt: -1 });
analyticsEventSchema.index({ productId: 1 });
analyticsEventSchema.index({ type: 1, productId: 1, createdAt: -1 });

const AnalyticsEvent: Model<IAnalyticsEvent> =
  mongoose.models.AnalyticsEvent ||
  mongoose.model<IAnalyticsEvent>("AnalyticsEvent", analyticsEventSchema);

export default AnalyticsEvent;

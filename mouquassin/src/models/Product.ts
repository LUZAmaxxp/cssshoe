import mongoose, { Schema, Document, Model } from "mongoose";

export interface IColorVariant {
  name: string;
  hex: string;
  images: string[];
  sizes: string[];
}

export interface IProduct extends Document {
  name: string;
  slug?: string;
  description: string;
  price: number;
  coverImage?: string;
  images: string[];
  sizes: string[];
  colors: IColorVariant[];
  category: string;
  isArchived: boolean;
  viewCount: number;
  likeCount: number;
  /** Per-size quantities; absent = inventory not tracked. */
  stock?: Record<string, number>;
  /** Optional 3D craft base (derby/moccasin design). Missing/null = photos only. */
  craftBase?: unknown;
  /** Featured pair shown in home-page buy bar / transitions. */
  featuredOnHome?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const colorVariantSchema = new Schema<IColorVariant>(
  {
    name: { type: String, required: true },
    hex: { type: String, default: "#000000" },
    images: { type: [String], default: [] },
    sizes: { type: [String], default: [] },
  },
  { _id: false }
);

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, maxlength: 200 },
    slug: { type: String, unique: true, sparse: true },
    description: { type: String, required: true, maxlength: 2000 },
    price: { type: Number, required: true, min: 0 },
    coverImage: { type: String },
    images: { type: [String], default: [] },
    sizes: { type: [String], default: [] },
    colors: { type: [colorVariantSchema], default: [] },
    category: { type: String, required: true },
    isArchived: { type: Boolean, default: false },
    viewCount: { type: Number, default: 0 },
    likeCount: { type: Number, default: 0 },
    // No default: legacy products stay untracked (unlimited) until edited.
    stock: { type: Map, of: Number },
    // Optional craft customisation base. Missing/null means photos only.
    craftBase: { type: Schema.Types.Mixed, default: null },
    // Featured pair shown on the home page.
    featuredOnHome: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Compound index for common query patterns
productSchema.index({ isArchived: 1, createdAt: -1 });
productSchema.index({ isArchived: 1, category: 1, createdAt: -1 });
productSchema.index({ isArchived: 1, price: 1 });
productSchema.index({ category: 1 });

const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>("Product", productSchema);

export default Product;

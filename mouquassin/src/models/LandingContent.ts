import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILandingContent extends Document {
  key: string;
  data: Record<string, string>;
  updatedAt: Date;
}

const landingContentSchema = new Schema<ILandingContent>(
  {
    key: { type: String, required: true, unique: true, index: true, default: "main" },
    data: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const LandingContent: Model<ILandingContent> =
  mongoose.models.LandingContent ||
  mongoose.model<ILandingContent>("LandingContent", landingContentSchema);

export default LandingContent;

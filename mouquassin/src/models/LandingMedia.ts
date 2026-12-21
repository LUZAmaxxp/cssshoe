import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILandingMedia extends Document {
  slotId: string;
  url: string;
  mediaType: "image" | "video";
  updatedAt: Date;
}

const landingMediaSchema = new Schema<ILandingMedia>(
  {
    slotId: { type: String, required: true, unique: true, index: true },
    url: { type: String, required: true },
    mediaType: { type: String, enum: ["image", "video"], required: true },
  },
  { timestamps: true }
);

const LandingMedia: Model<ILandingMedia> =
  mongoose.models.LandingMedia || mongoose.model<ILandingMedia>("LandingMedia", landingMediaSchema);

export default LandingMedia;

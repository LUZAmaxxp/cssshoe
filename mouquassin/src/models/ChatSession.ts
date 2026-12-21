import mongoose, { Schema, Document, Model } from "mongoose";

export interface IChatSession extends Document {
  customerId: string;
  createdAt: Date;
  lastSeenAt: Date;
}

const chatSessionSchema = new Schema<IChatSession>(
  {
    customerId: { type: String, required: true, unique: true, index: true },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const ChatSession: Model<IChatSession> =
  mongoose.models.ChatSession ||
  mongoose.model<IChatSession>("ChatSession", chatSessionSchema);

export default ChatSession;

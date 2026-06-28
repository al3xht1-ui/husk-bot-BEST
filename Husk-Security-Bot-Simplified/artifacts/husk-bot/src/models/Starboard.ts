import mongoose, { Schema, Document } from "mongoose";

export interface IStarboard extends Document {
  guildId: string;
  originalMessageId: string;
  starboardMessageId: string;
  channelId: string;
  authorId: string;
  stars: string[];
  createdAt: Date;
}

const StarboardSchema = new Schema<IStarboard>(
  {
    guildId: { type: String, required: true, index: true },
    originalMessageId: { type: String, required: true },
    starboardMessageId: { type: String, required: true },
    channelId: { type: String, required: true },
    authorId: { type: String, required: true },
    stars: [String],
  },
  { timestamps: true }
);

StarboardSchema.index({ guildId: 1, originalMessageId: 1 }, { unique: true });

export const Starboard = mongoose.model<IStarboard>("Starboard", StarboardSchema);

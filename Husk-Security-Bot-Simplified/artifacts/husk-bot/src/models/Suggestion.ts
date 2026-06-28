import mongoose, { Schema, Document } from "mongoose";

export interface ISuggestion extends Document {
  guildId: string;
  suggestionId: number;
  userId: string;
  channelId: string;
  messageId?: string;
  content: string;
  status: "pending" | "approved" | "denied" | "implemented";
  upvotes: string[];
  downvotes: string[];
  reviewedBy?: string;
  reviewNote?: string;
  anonymous: boolean;
  createdAt: Date;
}

const SuggestionSchema = new Schema<ISuggestion>(
  {
    guildId: { type: String, required: true, index: true },
    suggestionId: { type: Number, required: true },
    userId: { type: String, required: true },
    channelId: { type: String, required: true },
    messageId: String,
    content: { type: String, required: true },
    status: { type: String, default: "pending", enum: ["pending", "approved", "denied", "implemented"] },
    upvotes: [String],
    downvotes: [String],
    reviewedBy: String,
    reviewNote: String,
    anonymous: { type: Boolean, default: false },
  },
  { timestamps: true }
);

SuggestionSchema.index({ guildId: 1, suggestionId: 1 }, { unique: true });

export const Suggestion = mongoose.model<ISuggestion>("Suggestion", SuggestionSchema);

export async function getNextSuggestionId(guildId: string): Promise<number> {
  const last = await Suggestion.findOne({ guildId }).sort({ suggestionId: -1 }).lean();
  return (last?.suggestionId ?? 0) + 1;
}

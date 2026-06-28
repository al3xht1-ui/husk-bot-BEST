import mongoose, { Schema, Document } from "mongoose";

export interface IReactionRole extends Document {
  guildId: string;
  channelId: string;
  messageId: string;
  type: "normal" | "unique" | "verify" | "drop";
  pairs: { emoji: string; roleId: string; description?: string }[];
  createdAt: Date;
}

const ReactionRoleSchema = new Schema<IReactionRole>(
  {
    guildId: { type: String, required: true, index: true },
    channelId: { type: String, required: true },
    messageId: { type: String, required: true },
    type: { type: String, default: "normal", enum: ["normal", "unique", "verify", "drop"] },
    pairs: [{ emoji: String, roleId: String, description: String }],
  },
  { timestamps: true }
);

ReactionRoleSchema.index({ guildId: 1, messageId: 1 }, { unique: true });

export const ReactionRole = mongoose.model<IReactionRole>("ReactionRole", ReactionRoleSchema);

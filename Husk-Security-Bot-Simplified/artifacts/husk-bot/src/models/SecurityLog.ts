import mongoose, { Schema, Document } from "mongoose";

export interface ISecurityLog extends Document {
  guildId: string;
  type: string;
  executorId: string;
  targetId?: string;
  details: Record<string, unknown>;
  action: "blocked" | "allowed" | "flagged";
  createdAt: Date;
}

const SecurityLogSchema = new Schema<ISecurityLog>(
  {
    guildId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    executorId: { type: String, required: true },
    targetId: String,
    details: { type: Schema.Types.Mixed, default: {} },
    action: { type: String, required: true, enum: ["blocked", "allowed", "flagged"] },
  },
  { timestamps: true }
);

SecurityLogSchema.index({ guildId: 1, createdAt: -1 });

export const SecurityLog = mongoose.model<ISecurityLog>("SecurityLog", SecurityLogSchema);

import mongoose, { Schema, Document } from "mongoose";

export type CaseType = "ban" | "kick" | "timeout" | "warn" | "mute" | "unmute" | "unban" | "softban" | "note";

export interface ICase extends Document {
  guildId: string;
  caseId: number;
  type: CaseType;
  userId: string;
  moderatorId: string;
  reason: string;
  duration?: number;
  expiresAt?: Date;
  active: boolean;
  createdAt: Date;
}

const CaseSchema = new Schema<ICase>(
  {
    guildId: { type: String, required: true, index: true },
    caseId: { type: Number, required: true },
    type: { type: String, required: true, enum: ["ban", "kick", "timeout", "warn", "mute", "unmute", "unban", "softban", "note"] },
    userId: { type: String, required: true, index: true },
    moderatorId: { type: String, required: true },
    reason: { type: String, default: "No reason provided" },
    duration: Number,
    expiresAt: Date,
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

CaseSchema.index({ guildId: 1, caseId: 1 }, { unique: true });
CaseSchema.index({ guildId: 1, userId: 1 });

export const Case = mongoose.model<ICase>("Case", CaseSchema);

export async function getNextCaseId(guildId: string): Promise<number> {
  const last = await Case.findOne({ guildId }).sort({ caseId: -1 }).lean();
  return (last?.caseId ?? 0) + 1;
}

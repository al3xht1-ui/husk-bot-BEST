import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  userId: string;
  guildId: string;
  xp: number;
  level: number;
  totalXp: number;
  voiceXp: number;
  lastXpAt: Date;
  voiceJoinedAt?: Date;
  afk: {
    enabled: boolean;
    message?: string;
    since?: Date;
  };
  reminders: {
    id: string;
    message: string;
    remindAt: Date;
    channelId: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    userId: { type: String, required: true, index: true },
    guildId: { type: String, required: true, index: true },
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 0 },
    totalXp: { type: Number, default: 0 },
    voiceXp: { type: Number, default: 0 },
    lastXpAt: { type: Date, default: Date.now },
    voiceJoinedAt: Date,
    afk: {
      enabled: { type: Boolean, default: false },
      message: String,
      since: Date,
    },
    reminders: [
      {
        id: String,
        message: String,
        remindAt: Date,
        channelId: String,
      },
    ],
  },
  { timestamps: true }
);

UserSchema.index({ guildId: 1, userId: 1 }, { unique: true });
UserSchema.index({ guildId: 1, totalXp: -1 });

export const User = mongoose.model<IUser>("User", UserSchema);

export function xpForLevel(level: number): number {
  return 5 * level * level + 50 * level + 100;
}

export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let i = 0; i < level; i++) total += xpForLevel(i);
  return total;
}

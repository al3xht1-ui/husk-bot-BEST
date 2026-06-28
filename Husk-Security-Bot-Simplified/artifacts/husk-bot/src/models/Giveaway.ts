import mongoose, { Schema, Document } from "mongoose";

export interface IGiveaway extends Document {
  guildId: string;
  channelId: string;
  messageId: string;
  hostId: string;
  prize: string;
  description?: string;
  winnersCount: number;
  winners: string[];
  entries: string[];
  requirements: {
    roles: string[];
    minLevel?: number;
    minMessages?: number;
  };
  endsAt: Date;
  ended: boolean;
  paused: boolean;
  createdAt: Date;
}

const GiveawaySchema = new Schema<IGiveaway>(
  {
    guildId: { type: String, required: true, index: true },
    channelId: { type: String, required: true },
    messageId: { type: String, required: true, unique: true },
    hostId: { type: String, required: true },
    prize: { type: String, required: true },
    description: String,
    winnersCount: { type: Number, default: 1 },
    winners: [String],
    entries: [String],
    requirements: {
      roles: [String],
      minLevel: Number,
      minMessages: Number,
    },
    endsAt: { type: Date, required: true },
    ended: { type: Boolean, default: false },
    paused: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Giveaway = mongoose.model<IGiveaway>("Giveaway", GiveawaySchema);

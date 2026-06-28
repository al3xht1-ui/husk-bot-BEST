import mongoose, { Schema, Document } from "mongoose";

export interface IVoiceChannel extends Document {
  guildId: string;
  channelId: string;
  ownerId: string;
  name: string;
  userLimit: number;
  locked: boolean;
  hidden: boolean;
  allowedUsers: string[];
  bannedUsers: string[];
  createdAt: Date;
}

const VoiceChannelSchema = new Schema<IVoiceChannel>(
  {
    guildId: { type: String, required: true, index: true },
    channelId: { type: String, required: true, unique: true },
    ownerId: { type: String, required: true },
    name: { type: String, required: true },
    userLimit: { type: Number, default: 0 },
    locked: { type: Boolean, default: false },
    hidden: { type: Boolean, default: false },
    allowedUsers: [String],
    bannedUsers: [String],
  },
  { timestamps: true }
);

export const VoiceChannel = mongoose.model<IVoiceChannel>("VoiceChannel", VoiceChannelSchema);

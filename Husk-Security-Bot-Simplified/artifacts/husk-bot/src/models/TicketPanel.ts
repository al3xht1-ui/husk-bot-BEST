import mongoose, { Schema, Document } from "mongoose";

export interface ITicketPanel extends Document {
  guildId: string;
  panelId: string;
  name: string;
  channelId: string;
  messageId?: string;
  embedTitle: string;
  embedDescription: string;
  embedColor: string;
  buttonLabel: string;
  buttonEmoji?: string;
  categories: {
    id: string;
    name: string;
    description?: string;
    emoji?: string;
    categoryChannel?: string;
    supportRoles: string[];
    questions: { id: string; label: string; placeholder?: string; required: boolean; style: "short" | "long" }[];
  }[];
  createdAt: Date;
}

const TicketPanelSchema = new Schema<ITicketPanel>(
  {
    guildId: { type: String, required: true, index: true },
    panelId: { type: String, required: true },
    name: { type: String, required: true },
    channelId: { type: String, required: true },
    messageId: String,
    embedTitle: { type: String, default: "Support Tickets" },
    embedDescription: { type: String, default: "Click the button below to open a ticket." },
    embedColor: { type: String, default: "#5865F2" },
    buttonLabel: { type: String, default: "Open Ticket" },
    buttonEmoji: String,
    categories: [
      {
        id: String,
        name: String,
        description: String,
        emoji: String,
        categoryChannel: String,
        supportRoles: [String],
        questions: [
          {
            id: String,
            label: String,
            placeholder: String,
            required: { type: Boolean, default: true },
            style: { type: String, default: "short", enum: ["short", "long"] },
          },
        ],
      },
    ],
  },
  { timestamps: true }
);

TicketPanelSchema.index({ guildId: 1, panelId: 1 }, { unique: true });

export const TicketPanel = mongoose.model<ITicketPanel>("TicketPanel", TicketPanelSchema);

import mongoose, { Schema, Document } from "mongoose";

export interface ITicket extends Document {
  guildId: string;
  ticketId: number;
  channelId: string;
  userId: string;
  panelId?: string;
  category?: string;
  subject?: string;
  status: "open" | "closed" | "claimed";
  claimedBy?: string;
  staffNotes: { authorId: string; note: string; createdAt: Date }[];
  messages: { authorId: string; content: string; attachments: string[]; timestamp: Date }[];
  closedBy?: string;
  closedAt?: Date;
  closeReason?: string;
  transcriptUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TicketSchema = new Schema<ITicket>(
  {
    guildId: { type: String, required: true, index: true },
    ticketId: { type: Number, required: true },
    channelId: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    panelId: String,
    category: String,
    subject: String,
    status: { type: String, default: "open", enum: ["open", "closed", "claimed"] },
    claimedBy: String,
    staffNotes: [{ authorId: String, note: String, createdAt: { type: Date, default: Date.now } }],
    messages: [{ authorId: String, content: String, attachments: [String], timestamp: { type: Date, default: Date.now } }],
    closedBy: String,
    closedAt: Date,
    closeReason: String,
    transcriptUrl: String,
  },
  { timestamps: true }
);

TicketSchema.index({ guildId: 1, ticketId: 1 }, { unique: true });

export const Ticket = mongoose.model<ITicket>("Ticket", TicketSchema);

export async function getNextTicketId(guildId: string): Promise<number> {
  const last = await Ticket.findOne({ guildId }).sort({ ticketId: -1 }).lean();
  return (last?.ticketId ?? 0) + 1;
}

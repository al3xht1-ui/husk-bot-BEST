import mongoose, { Schema, Document } from "mongoose";

export interface IApplicationForm extends Document {
  guildId: string;
  formId: string;
  name: string;
  description?: string;
  roleId?: string;
  channelId?: string;
  questions: {
    id: string;
    label: string;
    placeholder?: string;
    required: boolean;
    style: "short" | "long";
    options?: string[];
  }[];
  enabled: boolean;
  cooldown: number;
  createdAt: Date;
}

export interface IApplication extends Document {
  guildId: string;
  formId: string;
  userId: string;
  answers: { questionId: string; question: string; answer: string }[];
  status: "pending" | "accepted" | "denied";
  reviewedBy?: string;
  reviewNote?: string;
  reviewedAt?: Date;
  messageId?: string;
  createdAt: Date;
}

const ApplicationFormSchema = new Schema<IApplicationForm>(
  {
    guildId: { type: String, required: true, index: true },
    formId: { type: String, required: true },
    name: { type: String, required: true },
    description: String,
    roleId: String,
    channelId: String,
    questions: [
      {
        id: String,
        label: String,
        placeholder: String,
        required: { type: Boolean, default: true },
        style: { type: String, default: "short", enum: ["short", "long"] },
        options: [String],
      },
    ],
    enabled: { type: Boolean, default: true },
    cooldown: { type: Number, default: 86400000 },
  },
  { timestamps: true }
);

ApplicationFormSchema.index({ guildId: 1, formId: 1 }, { unique: true });

const ApplicationSchema = new Schema<IApplication>(
  {
    guildId: { type: String, required: true, index: true },
    formId: { type: String, required: true },
    userId: { type: String, required: true, index: true },
    answers: [{ questionId: String, question: String, answer: String }],
    status: { type: String, default: "pending", enum: ["pending", "accepted", "denied"] },
    reviewedBy: String,
    reviewNote: String,
    reviewedAt: Date,
    messageId: String,
  },
  { timestamps: true }
);

export const ApplicationForm = mongoose.model<IApplicationForm>("ApplicationForm", ApplicationFormSchema);
export const Application = mongoose.model<IApplication>("Application", ApplicationSchema);

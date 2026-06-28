import mongoose, { Schema, Document } from "mongoose";

export interface IGuild extends Document {
  guildId: string;
  prefix: string;
  logChannels: {
    moderation?: string;
    security?: string;
    messages?: string;
    voice?: string;
    members?: string;
    roles?: string;
    channels?: string;
  };
  antinuke: {
    enabled: boolean;
    whitelist: string[];
    punishmentType: "ban" | "kick" | "strip";
    thresholds: {
      channelDelete: number;
      channelCreate: number;
      roleDelete: number;
      roleCreate: number;
      ban: number;
      kick: number;
      webhookCreate: number;
    };
    antiRaid: {
      enabled: boolean;
      joinThreshold: number;
      joinInterval: number;
      action: "kick" | "ban" | "timeout";
    };
    antiBot: boolean;
    antiWebhook: boolean;
    antiMassBan: boolean;
    antiMassKick: boolean;
  };
  automod: {
    enabled: boolean;
    antiSpam: { enabled: boolean; threshold: number; interval: number; action: string };
    antiFlood: { enabled: boolean; threshold: number; interval: number };
    antiScam: { enabled: boolean };
    antiPhishing: { enabled: boolean };
    antiInvite: { enabled: boolean; whitelist: string[] };
    antiLink: { enabled: boolean; whitelist: string[] };
    antiToxicity: { enabled: boolean; sensitivity: number };
    antiCaps: { enabled: boolean; threshold: number };
    antiGhostPing: { enabled: boolean };
    profanityFilter: { enabled: boolean; words: string[] };
    ignoredChannels: string[];
    ignoredRoles: string[];
    logChannel?: string;
  };
  welcome: {
    enabled: boolean;
    channel?: string;
    message?: string;
    embed: boolean;
    embedColor?: string;
    embedImage?: string;
    dmEnabled: boolean;
    dmMessage?: string;
  };
  leave: {
    enabled: boolean;
    channel?: string;
    message?: string;
  };
  autorole: {
    enabled: boolean;
    roles: string[];
    botRoles: string[];
  };
  verification: {
    enabled: boolean;
    channel?: string;
    role?: string;
    type: "button" | "captcha" | "reaction";
    message?: string;
  };
  starboard: {
    enabled: boolean;
    channel?: string;
    threshold: number;
    emoji: string;
    selfStar: boolean;
  };
  suggestions: {
    enabled: boolean;
    channel?: string;
    reviewChannel?: string;
    anonymous: boolean;
    threadDiscussion: boolean;
  };
  leveling: {
    enabled: boolean;
    xpPerMessage: [number, number];
    xpCooldown: number;
    voiceXpEnabled: boolean;
    voiceXpPerMinute: number;
    announceChannel?: string;
    announceType: "channel" | "dm" | "reply";
    noXpRoles: string[];
    noXpChannels: string[];
    stackRoles: boolean;
    levelRoles: { level: number; roleId: string }[];
  };
  joinToCreate: {
    enabled: boolean;
    category?: string;
    parentChannel?: string;
    nameTemplate: string;
    userLimit: number;
    bitrate: number;
  };
  ticketSettings: {
    enabled: boolean;
    category?: string;
    logChannel?: string;
    transcriptChannel?: string;
    supportRoles: string[];
    maxTicketsPerUser: number;
    closeOnLeave: boolean;
    requireReason: boolean;
  };
  applicationSettings: {
    enabled: boolean;
    logChannel?: string;
    reviewChannel?: string;
    staffRole?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const GuildSchema = new Schema<IGuild>(
  {
    guildId: { type: String, required: true, unique: true, index: true },
    prefix: { type: String, default: "!" },
    logChannels: {
      moderation: String,
      security: String,
      messages: String,
      voice: String,
      members: String,
      roles: String,
      channels: String,
    },
    antinuke: {
      enabled: { type: Boolean, default: false },
      whitelist: [String],
      punishmentType: { type: String, default: "ban", enum: ["ban", "kick", "strip"] },
      thresholds: {
        channelDelete: { type: Number, default: 3 },
        channelCreate: { type: Number, default: 5 },
        roleDelete: { type: Number, default: 3 },
        roleCreate: { type: Number, default: 5 },
        ban: { type: Number, default: 5 },
        kick: { type: Number, default: 5 },
        webhookCreate: { type: Number, default: 3 },
      },
      antiRaid: {
        enabled: { type: Boolean, default: false },
        joinThreshold: { type: Number, default: 10 },
        joinInterval: { type: Number, default: 10 },
        action: { type: String, default: "kick", enum: ["kick", "ban", "timeout"] },
      },
      antiBot: { type: Boolean, default: false },
      antiWebhook: { type: Boolean, default: false },
      antiMassBan: { type: Boolean, default: false },
      antiMassKick: { type: Boolean, default: false },
    },
    automod: {
      enabled: { type: Boolean, default: false },
      antiSpam: {
        enabled: { type: Boolean, default: false },
        threshold: { type: Number, default: 5 },
        interval: { type: Number, default: 5000 },
        action: { type: String, default: "delete" },
      },
      antiFlood: {
        enabled: { type: Boolean, default: false },
        threshold: { type: Number, default: 10 },
        interval: { type: Number, default: 10000 },
      },
      antiScam: { enabled: { type: Boolean, default: false } },
      antiPhishing: { enabled: { type: Boolean, default: false } },
      antiInvite: { enabled: { type: Boolean, default: false }, whitelist: [String] },
      antiLink: { enabled: { type: Boolean, default: false }, whitelist: [String] },
      antiToxicity: { enabled: { type: Boolean, default: false }, sensitivity: { type: Number, default: 0.7 } },
      antiCaps: { enabled: { type: Boolean, default: false }, threshold: { type: Number, default: 70 } },
      antiGhostPing: { enabled: { type: Boolean, default: false } },
      profanityFilter: { enabled: { type: Boolean, default: false }, words: [String] },
      ignoredChannels: [String],
      ignoredRoles: [String],
      logChannel: String,
    },
    welcome: {
      enabled: { type: Boolean, default: false },
      channel: String,
      message: String,
      embed: { type: Boolean, default: false },
      embedColor: String,
      embedImage: String,
      dmEnabled: { type: Boolean, default: false },
      dmMessage: String,
    },
    leave: {
      enabled: { type: Boolean, default: false },
      channel: String,
      message: String,
    },
    autorole: {
      enabled: { type: Boolean, default: false },
      roles: [String],
      botRoles: [String],
    },
    verification: {
      enabled: { type: Boolean, default: false },
      channel: String,
      role: String,
      type: { type: String, default: "button", enum: ["button", "captcha", "reaction"] },
      message: String,
    },
    starboard: {
      enabled: { type: Boolean, default: false },
      channel: String,
      threshold: { type: Number, default: 3 },
      emoji: { type: String, default: "⭐" },
      selfStar: { type: Boolean, default: false },
    },
    suggestions: {
      enabled: { type: Boolean, default: false },
      channel: String,
      reviewChannel: String,
      anonymous: { type: Boolean, default: false },
      threadDiscussion: { type: Boolean, default: true },
    },
    leveling: {
      enabled: { type: Boolean, default: false },
      xpPerMessage: { type: [Number], default: [15, 25] },
      xpCooldown: { type: Number, default: 60 },
      voiceXpEnabled: { type: Boolean, default: false },
      voiceXpPerMinute: { type: Number, default: 5 },
      announceChannel: String,
      announceType: { type: String, default: "channel", enum: ["channel", "dm", "reply"] },
      noXpRoles: [String],
      noXpChannels: [String],
      stackRoles: { type: Boolean, default: false },
      levelRoles: [{ level: Number, roleId: String }],
    },
    joinToCreate: {
      enabled: { type: Boolean, default: false },
      category: String,
      parentChannel: String,
      nameTemplate: { type: String, default: "{user}'s Channel" },
      userLimit: { type: Number, default: 0 },
      bitrate: { type: Number, default: 64000 },
    },
    ticketSettings: {
      enabled: { type: Boolean, default: false },
      category: String,
      logChannel: String,
      transcriptChannel: String,
      supportRoles: [String],
      maxTicketsPerUser: { type: Number, default: 1 },
      closeOnLeave: { type: Boolean, default: false },
      requireReason: { type: Boolean, default: false },
    },
    applicationSettings: {
      enabled: { type: Boolean, default: false },
      logChannel: String,
      reviewChannel: String,
      staffRole: String,
    },
  },
  { timestamps: true }
);

export const Guild = mongoose.model<IGuild>("Guild", GuildSchema);

export async function getGuild(guildId: string): Promise<IGuild> {
  let guild = await Guild.findOne({ guildId });
  if (!guild) {
    guild = await Guild.create({ guildId });
  }
  return guild;
}

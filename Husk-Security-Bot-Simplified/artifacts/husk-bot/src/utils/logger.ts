import { Client, EmbedBuilder, TextChannel } from "discord.js";
import { getGuild } from "../models/Guild.js";
import { config } from "../config/index.js";

export async function sendLog(
  client: Client,
  guildId: string,
  logType: keyof typeof channelMap,
  embed: EmbedBuilder
): Promise<void> {
  try {
    const guild = await getGuild(guildId);
    const channelId = guild.logChannels[channelMap[logType]];
    if (!channelId) return;

    const channel = client.channels.cache.get(channelId) as TextChannel | undefined;
    if (!channel) return;

    await channel.send({ embeds: [embed] });
  } catch {}
}

const channelMap = {
  moderation: "moderation",
  security: "security",
  messages: "messages",
  voice: "voice",
  members: "members",
  roles: "roles",
  channels: "channels",
} as const;

export function createModerationLog(action: string, userId: string, moderatorId: string, reason: string, extras?: Record<string, string>): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(config.colors.primary)
    .setTitle(`🔨 ${action}`)
    .addFields(
      { name: "User", value: `<@${userId}> (\`${userId}\`)`, inline: true },
      { name: "Moderator", value: `<@${moderatorId}>`, inline: true },
      { name: "Reason", value: reason }
    )
    .setTimestamp();
  if (extras) {
    for (const [k, v] of Object.entries(extras)) {
      embed.addFields({ name: k, value: v, inline: true });
    }
  }
  return embed;
}

export function createSecurityLog(type: string, executorId: string, details: string): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(config.colors.security)
    .setTitle(`🛡️ Security: ${type}`)
    .setDescription(details)
    .addFields({ name: "Executor", value: `<@${executorId}> (\`${executorId}\`)`, inline: true })
    .setTimestamp();
}

export function createMessageLog(action: string, authorId: string, channelId: string, content: string): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(config.colors.warning)
    .setTitle(`💬 Message ${action}`)
    .addFields(
      { name: "Author", value: `<@${authorId}>`, inline: true },
      { name: "Channel", value: `<#${channelId}>`, inline: true },
      { name: "Content", value: content.slice(0, 1024) || "*empty*" }
    )
    .setTimestamp();
}

export function createMemberLog(action: string, userId: string, tag: string, extras?: Record<string, string>): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(action.includes("Join") ? config.colors.success : config.colors.error)
    .setTitle(`👥 Member ${action}`)
    .addFields({ name: "User", value: `${tag} (\`${userId}\`)`, inline: true })
    .setTimestamp();
  if (extras) {
    for (const [k, v] of Object.entries(extras)) {
      embed.addFields({ name: k, value: v, inline: true });
    }
  }
  return embed;
}

export function createVoiceLog(action: string, userId: string, channelId?: string, newChannelId?: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(config.colors.info)
    .setTitle(`🔊 Voice ${action}`)
    .addFields({ name: "User", value: `<@${userId}>`, inline: true })
    .setTimestamp();
  if (channelId) embed.addFields({ name: "Channel", value: `<#${channelId}>`, inline: true });
  if (newChannelId) embed.addFields({ name: "New Channel", value: `<#${newChannelId}>`, inline: true });
  return embed;
}

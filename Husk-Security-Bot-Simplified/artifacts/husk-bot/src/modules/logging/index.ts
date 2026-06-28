import { Client, Message, GuildMember, Role, Channel, Guild, AuditLogEvent } from "discord.js";
import { sendLog } from "../../utils/logger.js";
import { createMessageLog, createMemberLog } from "../../utils/logger.js";
import { EmbedBuilder } from "discord.js";
import { config } from "../../config/index.js";

export async function logMessageDelete(client: Client, message: Message): Promise<void> {
  if (!message.guild || message.author?.bot) return;
  const embed = createMessageLog("Deleted", message.author?.id ?? "unknown", message.channelId, message.content);
  await sendLog(client, message.guild.id, "messages", embed);
}

export async function logMessageEdit(client: Client, oldMsg: Message, newMsg: Message): Promise<void> {
  if (!newMsg.guild || newMsg.author?.bot) return;
  if (oldMsg.content === newMsg.content) return;
  const embed = new EmbedBuilder()
    .setColor(config.colors.warning)
    .setTitle("💬 Message Edited")
    .addFields(
      { name: "Author", value: `<@${newMsg.author.id}>`, inline: true },
      { name: "Channel", value: `<#${newMsg.channelId}>`, inline: true },
      { name: "Before", value: oldMsg.content?.slice(0, 1024) || "*empty*" },
      { name: "After", value: newMsg.content?.slice(0, 1024) || "*empty*" },
      { name: "Jump", value: `[Go to message](${newMsg.url})`, inline: true }
    )
    .setTimestamp();
  await sendLog(client, newMsg.guild.id, "messages", embed);
}

export async function logRoleUpdate(client: Client, oldRole: Role, newRole: Role): Promise<void> {
  const changes: string[] = [];
  if (oldRole.name !== newRole.name) changes.push(`Name: \`${oldRole.name}\` → \`${newRole.name}\``);
  if (oldRole.color !== newRole.color) changes.push(`Color: \`${oldRole.hexColor}\` → \`${newRole.hexColor}\``);
  if (oldRole.permissions.bitfield !== newRole.permissions.bitfield) changes.push(`Permissions updated`);
  if (oldRole.hoist !== newRole.hoist) changes.push(`Hoisted: \`${oldRole.hoist}\` → \`${newRole.hoist}\``);
  if (oldRole.mentionable !== newRole.mentionable) changes.push(`Mentionable: \`${oldRole.mentionable}\` → \`${newRole.mentionable}\``);
  if (changes.length === 0) return;

  const embed = new EmbedBuilder()
    .setColor(config.colors.info)
    .setTitle("🎭 Role Updated")
    .setDescription(`Role: <@&${newRole.id}> (\`${newRole.name}\`)`)
    .addFields({ name: "Changes", value: changes.join("\n") })
    .setTimestamp();
  await sendLog(client, newRole.guild.id, "roles", embed);
}

export async function logRoleCreate(client: Client, role: Role): Promise<void> {
  const embed = new EmbedBuilder()
    .setColor(config.colors.success)
    .setTitle("🎭 Role Created")
    .addFields(
      { name: "Name", value: role.name, inline: true },
      { name: "Color", value: role.hexColor, inline: true },
      { name: "ID", value: role.id, inline: true }
    )
    .setTimestamp();
  await sendLog(client, role.guild.id, "roles", embed);
}

export async function logRoleDelete(client: Client, role: Role): Promise<void> {
  const embed = new EmbedBuilder()
    .setColor(config.colors.error)
    .setTitle("🎭 Role Deleted")
    .addFields(
      { name: "Name", value: role.name, inline: true },
      { name: "ID", value: role.id, inline: true }
    )
    .setTimestamp();
  await sendLog(client, role.guild.id, "roles", embed);
}

export async function logChannelCreate(client: Client, channel: any): Promise<void> {
  if (!channel.guild) return;
  const embed = new EmbedBuilder()
    .setColor(config.colors.success)
    .setTitle("📺 Channel Created")
    .addFields(
      { name: "Name", value: channel.name, inline: true },
      { name: "Type", value: String(channel.type), inline: true },
      { name: "ID", value: channel.id, inline: true }
    )
    .setTimestamp();
  await sendLog(client, channel.guild.id, "channels", embed);
}

export async function logChannelDelete(client: Client, channel: any): Promise<void> {
  if (!channel.guild) return;
  const embed = new EmbedBuilder()
    .setColor(config.colors.error)
    .setTitle("📺 Channel Deleted")
    .addFields(
      { name: "Name", value: channel.name, inline: true },
      { name: "Type", value: String(channel.type), inline: true },
      { name: "ID", value: channel.id, inline: true }
    )
    .setTimestamp();
  await sendLog(client, channel.guild.id, "channels", embed);
}

export async function logChannelUpdate(client: Client, oldChannel: any, newChannel: any): Promise<void> {
  if (!newChannel.guild) return;
  const changes: string[] = [];
  if (oldChannel.name !== newChannel.name) changes.push(`Name: \`${oldChannel.name}\` → \`${newChannel.name}\``);
  if (oldChannel.topic !== newChannel.topic) changes.push(`Topic changed`);
  if (oldChannel.nsfw !== newChannel.nsfw) changes.push(`NSFW: \`${oldChannel.nsfw}\` → \`${newChannel.nsfw}\``);
  if (oldChannel.rateLimitPerUser !== newChannel.rateLimitPerUser) changes.push(`Slowmode: \`${oldChannel.rateLimitPerUser}s\` → \`${newChannel.rateLimitPerUser}s\``);
  if (changes.length === 0) return;
  const embed = new EmbedBuilder()
    .setColor(config.colors.warning)
    .setTitle("📺 Channel Updated")
    .setDescription(`<#${newChannel.id}>`)
    .addFields({ name: "Changes", value: changes.join("\n") })
    .setTimestamp();
  await sendLog(client, newChannel.guild.id, "channels", embed);
}

import {
  Client, TextChannel, Guild, GuildMember, CategoryChannel,
  PermissionFlagsBits, ButtonBuilder, ButtonStyle, ActionRowBuilder,
  EmbedBuilder, ChannelType, Message
} from "discord.js";
import { getGuild } from "../../models/Guild.js";
import { Ticket, getNextTicketId } from "../../models/Ticket.js";
import { TicketPanel } from "../../models/TicketPanel.js";
import { config } from "../../config/index.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { sendLog } from "../../utils/logger.js";

export async function createTicket(
  client: Client,
  guild: Guild,
  member: GuildMember,
  panelId?: string,
  categoryId?: string,
  subject?: string,
  answers?: { questionId: string; question: string; answer: string }[]
): Promise<TextChannel | null> {
  const guildData = await getGuild(guild.id);
  if (!guildData.ticketSettings.enabled) return null;

  const existing = await Ticket.findOne({ guildId: guild.id, userId: member.id, status: { $in: ["open", "claimed"] } });
  if (existing && !panelId) {
    const ch = guild.channels.cache.get(existing.channelId);
    if (ch) return ch as TextChannel;
  }

  const count = await Ticket.countDocuments({ guildId: guild.id, userId: member.id, status: { $in: ["open", "claimed"] } });
  if (count >= guildData.ticketSettings.maxTicketsPerUser) return null;

  const ticketId = await getNextTicketId(guild.id);
  const ticketName = `ticket-${ticketId.toString().padStart(4, "0")}`;

  let parent: string | undefined = guildData.ticketSettings.category;
  if (panelId && categoryId) {
    const panel = await TicketPanel.findOne({ guildId: guild.id, panelId });
    const cat = panel?.categories.find(c => c.id === categoryId);
    if (cat?.categoryChannel) parent = cat.categoryChannel;
  }

  const channel = await guild.channels.create({
    name: ticketName,
    type: ChannelType.GuildText,
    parent: parent || undefined,
    permissionOverwrites: [
      { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: member.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
      { id: client.user!.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] },
      ...guildData.ticketSettings.supportRoles.map(r => ({
        id: r,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
      })),
    ],
  });

  await Ticket.create({
    guildId: guild.id,
    ticketId,
    channelId: channel.id,
    userId: member.id,
    panelId,
    category: categoryId,
    subject,
    answers: answers ?? [],
  });

  const embed = new EmbedBuilder()
    .setColor(config.colors.primary)
    .setTitle(`${config.emojis.ticket} Ticket #${ticketId.toString().padStart(4, "0")}`)
    .setDescription(`Welcome ${member}, support staff will be with you shortly.\n\nUse the buttons below to manage your ticket.`)
    .setTimestamp();

  if (answers && answers.length > 0) {
    for (const a of answers) {
      embed.addFields({ name: a.question, value: a.answer || "No answer provided" });
    }
  }

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`ticket:close:${channel.id}`).setLabel("Close").setStyle(ButtonStyle.Danger).setEmoji("🔒"),
    new ButtonBuilder().setCustomId(`ticket:claim:${channel.id}`).setLabel("Claim").setStyle(ButtonStyle.Success).setEmoji("✋"),
    new ButtonBuilder().setCustomId(`ticket:transcript:${channel.id}`).setLabel("Transcript").setStyle(ButtonStyle.Secondary).setEmoji("📄"),
  );

  await channel.send({ content: `${member} ${guildData.ticketSettings.supportRoles.map(r => `<@&${r}>`).join(" ")}`, embeds: [embed], components: [row] });

  if (guildData.ticketSettings.logChannel) {
    const logEmbed = new EmbedBuilder()
      .setColor(config.colors.success)
      .setTitle("Ticket Created")
      .addFields(
        { name: "User", value: `${member.user.tag} (\`${member.id}\`)`, inline: true },
        { name: "Channel", value: `<#${channel.id}>`, inline: true },
        { name: "Ticket ID", value: `#${ticketId}`, inline: true }
      )
      .setTimestamp();
    await sendLog(client, guild.id, "moderation", logEmbed);
  }

  return channel;
}

export async function closeTicket(
  client: Client,
  channel: TextChannel,
  closedBy: GuildMember,
  reason?: string
): Promise<void> {
  const ticket = await Ticket.findOne({ channelId: channel.id, status: { $in: ["open", "claimed"] } });
  if (!ticket) return;

  const messages: { authorId: string; content: string; attachments: string[]; timestamp: Date }[] = [];
  let before: string | undefined;

  while (true) {
    const fetched = await channel.messages.fetch({ limit: 100, before }).catch(() => null);
    if (!fetched || fetched.size === 0) break;
    for (const msg of fetched.values()) {
      messages.push({
        authorId: msg.author.id,
        content: msg.content,
        attachments: [...msg.attachments.values()].map(a => a.url),
        timestamp: msg.createdAt,
      });
    }
    before = fetched.last()?.id;
    if (fetched.size < 100) break;
  }

  ticket.status = "closed";
  ticket.closedBy = closedBy.id;
  ticket.closedAt = new Date();
  ticket.closeReason = reason ?? "No reason provided";
  ticket.messages = messages.reverse();
  await ticket.save();

  const guildData = await getGuild(channel.guild.id);

  if (guildData.ticketSettings.transcriptChannel) {
    const transcript = generateTranscript(ticket.messages, channel.guild.id);
    const transcriptChannel = channel.guild.channels.cache.get(guildData.ticketSettings.transcriptChannel) as TextChannel;
    if (transcriptChannel) {
      const transcriptEmbed = new EmbedBuilder()
        .setColor(config.colors.info)
        .setTitle(`Ticket #${ticket.ticketId} Transcript`)
        .addFields(
          { name: "Opened By", value: `<@${ticket.userId}>`, inline: true },
          { name: "Closed By", value: `<@${closedBy.id}>`, inline: true },
          { name: "Messages", value: String(messages.length), inline: true },
          { name: "Reason", value: reason ?? "No reason provided" }
        )
        .setTimestamp(ticket.closedAt);
      await transcriptChannel.send({ embeds: [transcriptEmbed] });
    }
  }

  await channel.permissionOverwrites.edit(ticket.userId, { SendMessages: false }).catch(() => {});

  const closeEmbed = new EmbedBuilder()
    .setColor(config.colors.error)
    .setTitle("Ticket Closed")
    .setDescription(`This ticket has been closed by ${closedBy}.\nReason: ${reason ?? "No reason provided"}`)
    .setTimestamp();

  const reopenRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`ticket:reopen:${channel.id}`).setLabel("Reopen").setStyle(ButtonStyle.Success).setEmoji("🔓"),
    new ButtonBuilder().setCustomId(`ticket:delete:${channel.id}`).setLabel("Delete").setStyle(ButtonStyle.Danger).setEmoji("🗑️"),
  );

  await channel.send({ embeds: [closeEmbed], components: [reopenRow] });
}

export async function reopenTicket(client: Client, channel: TextChannel, reopenedBy: GuildMember): Promise<void> {
  const ticket = await Ticket.findOne({ channelId: channel.id, status: "closed" });
  if (!ticket) return;

  ticket.status = "open";
  await ticket.save();

  await channel.permissionOverwrites.edit(ticket.userId, {
    ViewChannel: true,
    SendMessages: true,
    ReadMessageHistory: true,
  }).catch(() => {});

  const embed = successEmbed("Ticket Reopened", `This ticket has been reopened by ${reopenedBy}.`);
  await channel.send({ embeds: [embed] });
}

function generateTranscript(messages: { authorId: string; content: string; timestamp: Date }[], guildId: string): string {
  return messages.map(m => `[${new Date(m.timestamp).toISOString()}] <${m.authorId}>: ${m.content}`).join("\n");
}

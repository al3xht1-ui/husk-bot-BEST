import {
  SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction,
  EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, TextChannel
} from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { createTicket, closeTicket } from "../../modules/tickets/index.js";
import { Ticket } from "../../models/Ticket.js";
import { TicketPanel } from "../../models/TicketPanel.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";
import { v4 as uuidv4 } from "uuid";

export default {
  data: new SlashCommandBuilder()
    .setName("ticket")
    .setDescription("Manage tickets")
    .addSubcommand(s => s.setName("open").setDescription("Open a ticket")
      .addStringOption(o => o.setName("subject").setDescription("What is your ticket about?")))
    .addSubcommand(s => s.setName("close").setDescription("Close current ticket")
      .addStringOption(o => o.setName("reason").setDescription("Reason")))
    .addSubcommand(s => s.setName("claim").setDescription("Claim current ticket"))
    .addSubcommand(s => s.setName("add").setDescription("Add user to ticket")
      .addUserOption(o => o.setName("user").setDescription("User to add").setRequired(true)))
    .addSubcommand(s => s.setName("remove").setDescription("Remove user from ticket")
      .addUserOption(o => o.setName("user").setDescription("User to remove").setRequired(true)))
    .addSubcommand(s => s.setName("note").setDescription("Add staff note")
      .addStringOption(o => o.setName("note").setDescription("Note content").setRequired(true)))
    .addSubcommand(s => s.setName("panel").setDescription("Create a ticket panel")
      .addChannelOption(o => o.setName("channel").setDescription("Channel for panel").setRequired(true))
      .addStringOption(o => o.setName("title").setDescription("Panel title"))
      .addStringOption(o => o.setName("description").setDescription("Panel description")))
    .addSubcommand(s => s.setName("list").setDescription("List open tickets"))
    .setDefaultMemberPermissions(PermissionFlagsBits.SendMessages),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guildData = await getGuild(interaction.guild!.id);

    if (sub === "open") {
      const subject = interaction.options.getString("subject") ?? undefined;
      const channel = await createTicket(interaction.client, interaction.guild!, interaction.member as any, undefined, undefined, subject);
      if (!channel) return void interaction.editReply({ embeds: [errorEmbed("Error", "Could not create ticket. You may have reached the maximum.")] });
      await interaction.editReply({ embeds: [successEmbed("Ticket Created", `Your ticket: <#${channel.id}>`)] });

    } else if (sub === "close") {
      const reason = interaction.options.getString("reason") ?? "Closed by staff";
      const ticket = await Ticket.findOne({ channelId: interaction.channelId, status: { $in: ["open", "claimed"] } });
      if (!ticket) return void interaction.editReply({ embeds: [errorEmbed("Not a Ticket", "This is not an active ticket channel.")] });
      await closeTicket(interaction.client, interaction.channel as TextChannel, interaction.member as any, reason);
      await interaction.editReply({ embeds: [successEmbed("Ticket Closed", "This ticket has been closed.")] });

    } else if (sub === "claim") {
      const ticket = await Ticket.findOne({ channelId: interaction.channelId });
      if (!ticket) return void interaction.editReply({ embeds: [errorEmbed("Not a Ticket", "This is not a ticket channel.")] });
      if (ticket.claimedBy) return void interaction.editReply({ embeds: [errorEmbed("Already Claimed", `Already claimed by <@${ticket.claimedBy}>.`)] });
      ticket.claimedBy = interaction.user.id;
      ticket.status = "claimed";
      await ticket.save();
      await interaction.editReply({ embeds: [successEmbed("Claimed", "You have claimed this ticket.")] });

    } else if (sub === "add") {
      const user = interaction.options.getUser("user", true);
      await (interaction.channel as TextChannel).permissionOverwrites.edit(user.id, {
        ViewChannel: true, SendMessages: true, ReadMessageHistory: true,
      });
      await interaction.editReply({ embeds: [successEmbed("User Added", `${user} has been added to the ticket.`)] });

    } else if (sub === "remove") {
      const user = interaction.options.getUser("user", true);
      await (interaction.channel as TextChannel).permissionOverwrites.edit(user.id, { ViewChannel: false });
      await interaction.editReply({ embeds: [successEmbed("User Removed", `${user} has been removed from the ticket.`)] });

    } else if (sub === "note") {
      const note = interaction.options.getString("note", true);
      const ticket = await Ticket.findOne({ channelId: interaction.channelId });
      if (!ticket) return void interaction.editReply({ embeds: [errorEmbed("Not a Ticket", "This is not a ticket channel.")] });
      ticket.staffNotes.push({ authorId: interaction.user.id, note, createdAt: new Date() });
      await ticket.save();
      await interaction.editReply({ embeds: [successEmbed("Note Added", `Staff note saved.`)] });

    } else if (sub === "panel") {
      const channel = interaction.options.getChannel("channel", true);
      const title = interaction.options.getString("title") ?? "Support Tickets";
      const description = interaction.options.getString("description") ?? "Click the button below to open a support ticket.";
      const panelId = uuidv4().slice(0, 8);
      const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle(title)
        .setDescription(description)
        .setTimestamp();
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(`ticket:open:${panelId}`).setLabel("Open Ticket").setStyle(ButtonStyle.Primary).setEmoji("🎫"),
      );
      const targetChannel = interaction.guild!.channels.cache.get(channel.id) as TextChannel;
      const msg = await targetChannel.send({ embeds: [embed], components: [row] });
      await TicketPanel.create({ guildId: interaction.guild!.id, panelId, name: title, channelId: channel.id, messageId: msg.id, embedTitle: title, embedDescription: description, embedColor: "#5865F2", buttonLabel: "Open Ticket", categories: [] });
      await interaction.editReply({ embeds: [successEmbed("Panel Created", `Ticket panel created in <#${channel.id}>.`)] });

    } else if (sub === "list") {
      const tickets = await Ticket.find({ guildId: interaction.guild!.id, status: { $in: ["open", "claimed"] } });
      if (tickets.length === 0) return void interaction.editReply({ embeds: [errorEmbed("No Tickets", "No open tickets.")] });
      const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle("Open Tickets")
        .setDescription(tickets.map(t => `**#${t.ticketId}** <#${t.channelId}> — <@${t.userId}> — ${t.status}${t.claimedBy ? ` (claimed by <@${t.claimedBy}>)` : ""}`).join("\n"))
        .setTimestamp();
      await interaction.editReply({ embeds: [embed] });
    }
  },
};

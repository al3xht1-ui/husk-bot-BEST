import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed, parseDuration } from "../../utils/embeds.js";
import { createGiveaway, endGiveaway, rerollGiveaway } from "../../modules/giveaways/index.js";
import { Giveaway } from "../../models/Giveaway.js";

export default {
  data: new SlashCommandBuilder()
    .setName("giveaway")
    .setDescription("Manage giveaways")
    .addSubcommand(s => s.setName("start").setDescription("Start a giveaway")
      .addStringOption(o => o.setName("prize").setDescription("Prize").setRequired(true))
      .addStringOption(o => o.setName("duration").setDescription("Duration (e.g. 1h, 1d)").setRequired(true))
      .addChannelOption(o => o.setName("channel").setDescription("Channel").setRequired(true))
      .addIntegerOption(o => o.setName("winners").setDescription("Number of winners").setMinValue(1).setMaxValue(20))
      .addStringOption(o => o.setName("description").setDescription("Description")))
    .addSubcommand(s => s.setName("end").setDescription("End a giveaway early")
      .addStringOption(o => o.setName("message_id").setDescription("Message ID of giveaway").setRequired(true)))
    .addSubcommand(s => s.setName("reroll").setDescription("Reroll a giveaway")
      .addStringOption(o => o.setName("message_id").setDescription("Message ID").setRequired(true))
      .addIntegerOption(o => o.setName("count").setDescription("Number of new winners").setMinValue(1)))
    .addSubcommand(s => s.setName("list").setDescription("List active giveaways"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();

    if (sub === "start") {
      const prize = interaction.options.getString("prize", true);
      const durationStr = interaction.options.getString("duration", true);
      const channel = interaction.options.getChannel("channel", true);
      const winners = interaction.options.getInteger("winners") ?? 1;
      const description = interaction.options.getString("description") ?? undefined;
      const duration = parseDuration(durationStr);
      if (!duration) return void interaction.editReply({ embeds: [errorEmbed("Invalid Duration", "Use format: 1h, 30m, 7d")] });
      const msgId = await createGiveaway(interaction.client, channel.id, interaction.guild!.id, interaction.user.id, prize, duration, winners, description);
      if (!msgId) return void interaction.editReply({ embeds: [errorEmbed("Error", "Failed to create giveaway.")] });
      await interaction.editReply({ embeds: [successEmbed("Giveaway Started", `Giveaway for **${prize}** started in <#${channel.id}>!`)] });
    } else if (sub === "end") {
      const messageId = interaction.options.getString("message_id", true);
      await endGiveaway(interaction.client, messageId);
      await interaction.editReply({ embeds: [successEmbed("Giveaway Ended", "The giveaway has been ended.")] });
    } else if (sub === "reroll") {
      const messageId = interaction.options.getString("message_id", true);
      const count = interaction.options.getInteger("count") ?? 1;
      const winners = await rerollGiveaway(interaction.client, messageId, count);
      if (winners.length === 0) return void interaction.editReply({ embeds: [errorEmbed("Error", "No entries to reroll.")] });
      await interaction.editReply({ embeds: [successEmbed("Rerolled", `New winner(s): ${winners.map(w => `<@${w}>`).join(", ")}`)] });
    } else if (sub === "list") {
      const active = await Giveaway.find({ guildId: interaction.guild!.id, ended: false });
      if (active.length === 0) return void interaction.editReply({ embeds: [errorEmbed("No Active Giveaways", "There are no active giveaways.")] });
      const { EmbedBuilder } = await import("discord.js");
      const { config } = await import("../../config/index.js");
      const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle("Active Giveaways")
        .setDescription(active.map(g => `**${g.prize}** | <#${g.channelId}> | Ends <t:${Math.floor(g.endsAt.getTime() / 1000)}:R> | ${g.entries.length} entries`).join("\n"))
        .setTimestamp();
      await interaction.editReply({ embeds: [embed] });
    }
  },
};

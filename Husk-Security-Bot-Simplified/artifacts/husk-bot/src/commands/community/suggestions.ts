import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { Suggestion } from "../../models/Suggestion.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("suggestions")
    .setDescription("Manage the suggestions system")
    .addSubcommand(s => s.setName("setup").setDescription("Setup suggestions")
      .addChannelOption(o => o.setName("channel").setDescription("Suggestion channel").setRequired(true))
      .addBooleanOption(o => o.setName("anonymous").setDescription("Anonymous suggestions?"))
      .addBooleanOption(o => o.setName("threads").setDescription("Auto-create discussion threads?")))
    .addSubcommand(s => s.setName("disable").setDescription("Disable suggestions"))
    .addSubcommand(s => s.setName("approve").setDescription("Approve a suggestion")
      .addIntegerOption(o => o.setName("id").setDescription("Suggestion ID").setRequired(true))
      .addStringOption(o => o.setName("reason").setDescription("Reason")))
    .addSubcommand(s => s.setName("deny").setDescription("Deny a suggestion")
      .addIntegerOption(o => o.setName("id").setDescription("Suggestion ID").setRequired(true))
      .addStringOption(o => o.setName("reason").setDescription("Reason")))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guild = await getGuild(interaction.guild!.id);

    if (sub === "setup") {
      const channel = interaction.options.getChannel("channel", true);
      const anonymous = interaction.options.getBoolean("anonymous") ?? false;
      const threads = interaction.options.getBoolean("threads") ?? true;
      guild.suggestions.enabled = true;
      guild.suggestions.channel = channel.id;
      guild.suggestions.anonymous = anonymous;
      guild.suggestions.threadDiscussion = threads;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Suggestions Setup", `Suggestions → <#${channel.id}>. Anonymous: ${anonymous ? "Yes" : "No"}. Threads: ${threads ? "Yes" : "No"}.`)] });
    } else if (sub === "disable") {
      guild.suggestions.enabled = false;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Disabled", "Suggestions system disabled.")] });
    } else if (sub === "approve" || sub === "deny") {
      const id = interaction.options.getInteger("id", true);
      const reason = interaction.options.getString("reason") ?? "No reason provided";
      const suggestion = await Suggestion.findOne({ guildId: interaction.guild!.id, suggestionId: id });
      if (!suggestion) return void interaction.editReply({ embeds: [errorEmbed("Not Found", `Suggestion #${id} not found.`)] });
      suggestion.status = sub === "approve" ? "approved" : "denied";
      suggestion.reviewedBy = interaction.user.id;
      suggestion.reviewReason = reason;
      await suggestion.save();
      if (suggestion.messageId && guild.suggestions.channel) {
        const channel = interaction.guild!.channels.cache.get(guild.suggestions.channel) as any;
        const msg = await channel?.messages.fetch(suggestion.messageId).catch(() => null);
        if (msg) {
          const embed = new EmbedBuilder()
            .setColor(sub === "approve" ? config.colors.success as any : config.colors.error as any)
            .setTitle(`Suggestion #${id} — ${sub === "approve" ? "Approved" : "Denied"}`)
            .setDescription(suggestion.content)
            .addFields(
              { name: "Status", value: sub === "approve" ? "✅ Approved" : "❌ Denied", inline: true },
              { name: "Reviewed By", value: `<@${interaction.user.id}>`, inline: true },
              { name: "Reason", value: reason },
            ).setTimestamp();
          await msg.edit({ embeds: [embed], components: [] });
        }
      }
      await interaction.editReply({ embeds: [successEmbed(`Suggestion ${sub === "approve" ? "Approved" : "Denied"}`, `Suggestion #${id} has been ${sub === "approve" ? "approved" : "denied"}.`)] });
    }
  },
};

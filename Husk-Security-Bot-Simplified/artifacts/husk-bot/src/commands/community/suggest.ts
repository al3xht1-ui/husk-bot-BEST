import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { Suggestion, getNextSuggestionId } from "../../models/Suggestion.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("suggest")
    .setDescription("Submit a suggestion")
    .addStringOption(o => o.setName("suggestion").setDescription("Your suggestion").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const content = interaction.options.getString("suggestion", true);
    const guildData = await getGuild(interaction.guild!.id);
    if (!guildData.suggestions.enabled || !guildData.suggestions.channel) {
      return void interaction.editReply({ embeds: [errorEmbed("Disabled", "Suggestions are not enabled in this server.")] });
    }
    const channel = interaction.guild!.channels.cache.get(guildData.suggestions.channel) as any;
    if (!channel) return void interaction.editReply({ embeds: [errorEmbed("Error", "Suggestion channel not found.")] });

    const suggestionId = await getNextSuggestionId(interaction.guild!.id);
    const suggestion = await Suggestion.create({
      guildId: interaction.guild!.id, suggestionId,
      userId: interaction.user.id, channelId: guildData.suggestions.channel,
      content, anonymous: guildData.suggestions.anonymous,
    });

    const embed = new EmbedBuilder()
      .setColor(config.colors.warning as any)
      .setTitle(`Suggestion #${suggestionId}`)
      .setDescription(content)
      .addFields(
        { name: "Status", value: "Pending", inline: true },
        { name: "Submitted By", value: guildData.suggestions.anonymous ? "Anonymous" : `<@${interaction.user.id}>`, inline: true },
        { name: "Votes", value: "👍 0 | 👎 0", inline: true }
      ).setTimestamp();

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId(`suggest:upvote:${suggestion._id}`).setLabel("Upvote").setStyle(ButtonStyle.Success).setEmoji("👍"),
      new ButtonBuilder().setCustomId(`suggest:downvote:${suggestion._id}`).setLabel("Downvote").setStyle(ButtonStyle.Danger).setEmoji("👎"),
    );
    const msg = await channel.send({ embeds: [embed], components: [row] });
    suggestion.messageId = msg.id;
    await suggestion.save();

    if (guildData.suggestions.threadDiscussion) {
      await msg.startThread({ name: `Suggestion #${suggestionId} Discussion`, autoArchiveDuration: 10080 }).catch(() => {});
    }
    await interaction.editReply({ embeds: [successEmbed("Submitted", `Your suggestion #${suggestionId} has been submitted!`)] });
  },
};

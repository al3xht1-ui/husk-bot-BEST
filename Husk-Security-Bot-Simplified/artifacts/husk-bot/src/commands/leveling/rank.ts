import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { User, xpForLevel } from "../../models/User.js";
import { config } from "../../config/index.js";
import { errorEmbed } from "../../utils/embeds.js";

export default {
  data: new SlashCommandBuilder()
    .setName("rank")
    .setDescription("Check your or another user's rank")
    .addUserOption(o => o.setName("user").setDescription("User to check")),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user") ?? interaction.user;
    const userData = await User.findOne({ guildId: interaction.guild!.id, userId: target.id });
    if (!userData) return void interaction.editReply({ embeds: [errorEmbed("No Data", `**${target.tag}** hasn't earned any XP yet.`)] });
    const rank = await User.countDocuments({ guildId: interaction.guild!.id, totalXp: { $gt: userData.totalXp } }) + 1;
    const neededXp = xpForLevel(userData.level);
    const embed = new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle(`Rank: ${target.tag}`)
      .setThumbnail(target.displayAvatarURL())
      .addFields(
        { name: "Rank", value: `#${rank}`, inline: true },
        { name: "Level", value: String(userData.level), inline: true },
        { name: "XP", value: `${userData.xp} / ${neededXp}`, inline: true },
        { name: "Total XP", value: String(userData.totalXp), inline: true },
        { name: "Voice XP", value: String(userData.voiceXp), inline: true },
      )
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
  },
};

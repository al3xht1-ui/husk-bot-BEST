import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { User } from "../../models/User.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("View the XP leaderboard")
    .addIntegerOption(o => o.setName("page").setDescription("Page number").setMinValue(1)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const page = (interaction.options.getInteger("page") ?? 1) - 1;
    const perPage = 10;
    const users = await User.find({ guildId: interaction.guild!.id }).sort({ totalXp: -1 }).skip(page * perPage).limit(perPage);
    const total = await User.countDocuments({ guildId: interaction.guild!.id });
    const embed = new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle(`XP Leaderboard — ${interaction.guild!.name}`)
      .setDescription(users.length === 0 ? "No data yet." : users.map((u, i) =>
        `**${page * perPage + i + 1}.** <@${u.userId}> — Level **${u.level}** | XP: **${u.totalXp}**`
      ).join("\n"))
      .setFooter({ text: `Page ${page + 1}/${Math.ceil(total / perPage) || 1} | ${total} users` })
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
  },
};

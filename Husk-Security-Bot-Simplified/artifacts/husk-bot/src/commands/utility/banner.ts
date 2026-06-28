import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { config } from "../../config/index.js";
import { errorEmbed } from "../../utils/embeds.js";

export default {
  data: new SlashCommandBuilder()
    .setName("banner")
    .setDescription("Get a user's banner")
    .addUserOption(o => o.setName("user").setDescription("User")),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = await (interaction.options.getUser("user") ?? interaction.user).fetch();
    const banner = target.bannerURL({ size: 1024 });
    if (!banner) return void interaction.reply({ embeds: [errorEmbed("No Banner", `**${target.tag}** has no banner.`)], ephemeral: true });
    const embed = new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle(`${target.tag}'s Banner`)
      .setImage(banner);
    await interaction.reply({ embeds: [embed] });
  },
};

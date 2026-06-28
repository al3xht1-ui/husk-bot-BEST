import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Get a user's avatar")
    .addUserOption(o => o.setName("user").setDescription("User")),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = interaction.options.getUser("user") ?? interaction.user;
    const member = interaction.guild?.members.cache.get(target.id);
    const embed = new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle(`${target.tag}'s Avatar`)
      .setImage(member?.displayAvatarURL({ size: 1024 }) ?? target.displayAvatarURL({ size: 1024 }))
      .addFields({ name: "Links", value: `[PNG](${target.displayAvatarURL({ extension: "png", size: 1024 })}) | [JPG](${target.displayAvatarURL({ extension: "jpg", size: 1024 })}) | [WEBP](${target.displayAvatarURL({ extension: "webp", size: 1024 })})` });
    await interaction.reply({ embeds: [embed] });
  },
};

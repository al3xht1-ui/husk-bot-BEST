import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { successEmbed } from "../../utils/embeds.js";
import { User } from "../../models/User.js";

export default {
  data: new SlashCommandBuilder()
    .setName("afk")
    .setDescription("Set your AFK status")
    .addStringOption(o => o.setName("message").setDescription("AFK message")),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const message = interaction.options.getString("message") ?? "AFK";
    let user = await User.findOne({ guildId: interaction.guild!.id, userId: interaction.user.id });
    if (!user) user = await User.create({ guildId: interaction.guild!.id, userId: interaction.user.id });
    user.afk = { enabled: true, message, since: new Date() };
    await user.save();
    await interaction.reply({ embeds: [successEmbed("AFK Set", `You are now AFK: ${message}`)] });
  },
};

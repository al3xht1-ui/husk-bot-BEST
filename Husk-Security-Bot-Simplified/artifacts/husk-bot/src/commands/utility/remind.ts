import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed, parseDuration, msToTime } from "../../utils/embeds.js";
import { User } from "../../models/User.js";
import { v4 as uuidv4 } from "uuid";

export default {
  data: new SlashCommandBuilder()
    .setName("remind")
    .setDescription("Set a reminder")
    .addStringOption(o => o.setName("time").setDescription("When to remind you (e.g. 10m, 2h, 1d)").setRequired(true))
    .addStringOption(o => o.setName("message").setDescription("Reminder message").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const timeStr = interaction.options.getString("time", true);
    const message = interaction.options.getString("message", true);
    const duration = parseDuration(timeStr);
    if (!duration) return void interaction.reply({ embeds: [errorEmbed("Invalid Time", "Use format: 10s, 5m, 2h, 7d")], ephemeral: true });
    const remindAt = new Date(Date.now() + duration);
    let user = await User.findOne({ guildId: interaction.guild!.id, userId: interaction.user.id });
    if (!user) user = await User.create({ guildId: interaction.guild!.id, userId: interaction.user.id });
    user.reminders.push({ id: uuidv4(), message, remindAt, channelId: interaction.channelId });
    await user.save();
    await interaction.reply({ embeds: [successEmbed("Reminder Set", `I'll remind you in **${msToTime(duration)}**: ${message}`)], ephemeral: true });
  },
};

import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, TextChannel } from "discord.js";
import { successEmbed } from "../../utils/embeds.js";

export default {
  data: new SlashCommandBuilder()
    .setName("slowmode")
    .setDescription("Set slowmode for a channel")
    .addIntegerOption(o => o.setName("seconds").setDescription("Slowmode delay in seconds (0 to disable)").setRequired(true).setMinValue(0).setMaxValue(21600))
    .addChannelOption(o => o.setName("channel").setDescription("Channel to set slowmode for"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const seconds = interaction.options.getInteger("seconds", true);
    const channel = (interaction.options.getChannel("channel") ?? interaction.channel) as TextChannel;
    await channel.setRateLimitPerUser(seconds);
    await interaction.editReply({ embeds: [successEmbed("Slowmode Set", seconds === 0 ? `Slowmode disabled in ${channel}.` : `Slowmode set to **${seconds}s** in ${channel}.`)] });
  },
};

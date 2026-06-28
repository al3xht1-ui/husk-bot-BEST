import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, TextChannel } from "discord.js";
import { successEmbed } from "../../utils/embeds.js";

export default {
  data: new SlashCommandBuilder()
    .setName("unlock")
    .setDescription("Unlock a channel")
    .addChannelOption(o => o.setName("channel").setDescription("Channel to unlock"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const channel = (interaction.options.getChannel("channel") ?? interaction.channel) as TextChannel;
    await channel.permissionOverwrites.edit(interaction.guild!.id, { SendMessages: null });
    await interaction.editReply({ embeds: [successEmbed("Channel Unlocked", `${channel} has been unlocked.`)] });
  },
};

import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, TextChannel } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";

export default {
  data: new SlashCommandBuilder()
    .setName("lock")
    .setDescription("Lock a channel")
    .addChannelOption(o => o.setName("channel").setDescription("Channel to lock (defaults to current)"))
    .addStringOption(o => o.setName("reason").setDescription("Reason for lock"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const channel = (interaction.options.getChannel("channel") ?? interaction.channel) as TextChannel;
    const reason = interaction.options.getString("reason") ?? "Channel locked by moderator";
    await channel.permissionOverwrites.edit(interaction.guild!.id, { SendMessages: false }, { reason });
    await interaction.editReply({ embeds: [successEmbed("Channel Locked", `${channel} has been locked.\nReason: ${reason}`)] });
    if (channel.id !== interaction.channelId) await channel.send({ embeds: [errorEmbed("Channel Locked", reason)] });
  },
};

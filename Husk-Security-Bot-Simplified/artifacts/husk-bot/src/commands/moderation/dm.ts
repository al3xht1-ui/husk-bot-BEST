import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";

export default {
  data: new SlashCommandBuilder()
    .setName("dm")
    .setDescription("Send a DM to a member")
    .addUserOption(o => o.setName("user").setDescription("User to DM").setRequired(true))
    .addStringOption(o => o.setName("message").setDescription("Message to send").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const target = interaction.options.getUser("user", true);
    const message = interaction.options.getString("message", true);
    try {
      await target.send({ content: `**Message from ${interaction.guild!.name} staff:**\n${message}` });
      await interaction.editReply({ embeds: [successEmbed("DM Sent", `Message sent to **${target.tag}**.`)] });
    } catch {
      await interaction.editReply({ embeds: [errorEmbed("Error", "Could not send DM. The user may have DMs disabled.")] });
    }
  },
};

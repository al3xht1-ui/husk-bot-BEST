import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { Case, getNextCaseId } from "../../models/Case.js";
import { sendLog, createModerationLog } from "../../utils/logger.js";

export default {
  data: new SlashCommandBuilder()
    .setName("unban")
    .setDescription("Unban a user")
    .addStringOption(o => o.setName("user_id").setDescription("User ID to unban").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason"))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const userId = interaction.options.getString("user_id", true);
    const reason = interaction.options.getString("reason") ?? "No reason provided";
    try {
      await interaction.guild!.bans.remove(userId, reason);
    } catch {
      return void interaction.editReply({ embeds: [errorEmbed("Error", "Could not unban this user. They may not be banned.")] });
    }
    const caseId = await getNextCaseId(interaction.guild!.id);
    await Case.create({ guildId: interaction.guild!.id, caseId, type: "unban", userId, moderatorId: interaction.user.id, reason });
    await sendLog(interaction.client, interaction.guild!.id, "moderation", createModerationLog("Unban", userId, interaction.user.id, reason));
    await interaction.editReply({ embeds: [successEmbed("Unbanned", `User \`${userId}\` has been unbanned.\nReason: ${reason}`)] });
  },
};

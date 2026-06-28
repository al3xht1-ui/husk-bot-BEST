import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { Case, getNextCaseId } from "../../models/Case.js";
import { sendLog, createModerationLog } from "../../utils/logger.js";

export default {
  data: new SlashCommandBuilder()
    .setName("softban")
    .setDescription("Ban and immediately unban to delete messages")
    .addUserOption(o => o.setName("user").setDescription("User to softban").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason"))
    .addIntegerOption(o => o.setName("delete_days").setDescription("Days of messages to delete (1-7)").setMinValue(1).setMaxValue(7))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user", true);
    const reason = interaction.options.getString("reason") ?? "No reason provided";
    const deleteDays = interaction.options.getInteger("delete_days") ?? 1;
    try {
      await interaction.guild!.members.ban(target.id, { reason: `Softban: ${reason}`, deleteMessageSeconds: deleteDays * 86400 });
      await interaction.guild!.bans.remove(target.id, "Softban: unban after message deletion");
    } catch {
      return void interaction.editReply({ embeds: [errorEmbed("Error", "Failed to softban this user.")] });
    }
    const caseId = await getNextCaseId(interaction.guild!.id);
    await Case.create({ guildId: interaction.guild!.id, caseId, type: "softban", userId: target.id, moderatorId: interaction.user.id, reason });
    await sendLog(interaction.client, interaction.guild!.id, "moderation", createModerationLog("Softban", target.id, interaction.user.id, reason));
    await interaction.editReply({ embeds: [successEmbed("Softbanned", `**${target.tag}** has been softbanned.\nReason: ${reason}`)] });
  },
};

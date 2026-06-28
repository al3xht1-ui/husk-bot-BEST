import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed, parseDuration } from "../../utils/embeds.js";
import { Case, getNextCaseId } from "../../models/Case.js";
import { canModerate } from "../../utils/permissions.js";
import { sendLog } from "../../utils/logger.js";
import { createModerationLog } from "../../utils/logger.js";

export default {
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban a member from the server")
    .addUserOption(o => o.setName("user").setDescription("User to ban").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason for ban"))
    .addStringOption(o => o.setName("duration").setDescription("Temporary ban duration (e.g. 7d, 24h)"))
    .addIntegerOption(o => o.setName("delete_messages").setDescription("Days of messages to delete (0-7)").setMinValue(0).setMaxValue(7))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user", true);
    const reason = interaction.options.getString("reason") ?? "No reason provided";
    const durationStr = interaction.options.getString("duration");
    const deleteMessages = interaction.options.getInteger("delete_messages") ?? 0;

    const member = interaction.guild!.members.cache.get(target.id);
    if (member) {
      if (!canModerate(interaction.member as any, member)) {
        return void interaction.editReply({ embeds: [errorEmbed("Permission Error", "You cannot moderate this member.")] });
      }
      if (!member.bannable) {
        return void interaction.editReply({ embeds: [errorEmbed("Permission Error", "I cannot ban this member.")] });
      }
    }

    const duration = durationStr ? parseDuration(durationStr) : null;
    const expiresAt = duration ? new Date(Date.now() + duration) : undefined;

    try {
      await interaction.guild!.members.ban(target.id, { reason, deleteMessageSeconds: deleteMessages * 86400 });
    } catch {
      return void interaction.editReply({ embeds: [errorEmbed("Error", "Failed to ban this user.")] });
    }

    const caseId = await getNextCaseId(interaction.guild!.id);
    await Case.create({
      guildId: interaction.guild!.id, caseId, type: "ban",
      userId: target.id, moderatorId: interaction.user.id,
      reason, duration: duration ?? undefined, expiresAt,
    });

    const logEmbed = createModerationLog("Ban", target.id, interaction.user.id, reason,
      duration ? { Duration: durationStr! } : undefined);
    await sendLog(interaction.client, interaction.guild!.id, "moderation", logEmbed);

    await interaction.editReply({ embeds: [successEmbed("Banned", `**${target.tag}** has been banned.\nReason: ${reason}${duration ? `\nDuration: ${durationStr}` : ""}`)] });
  },
};

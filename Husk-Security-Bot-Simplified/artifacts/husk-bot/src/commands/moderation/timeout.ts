import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed, parseDuration, msToTime } from "../../utils/embeds.js";
import { Case, getNextCaseId } from "../../models/Case.js";
import { canModerate } from "../../utils/permissions.js";
import { sendLog, createModerationLog } from "../../utils/logger.js";

export default {
  data: new SlashCommandBuilder()
    .setName("timeout")
    .setDescription("Timeout a member")
    .addUserOption(o => o.setName("user").setDescription("User to timeout").setRequired(true))
    .addStringOption(o => o.setName("duration").setDescription("Duration (e.g. 10m, 1h, 7d)").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user", true);
    const durationStr = interaction.options.getString("duration", true);
    const reason = interaction.options.getString("reason") ?? "No reason provided";
    const duration = parseDuration(durationStr);
    if (!duration) return void interaction.editReply({ embeds: [errorEmbed("Invalid Duration", "Use format: 10s, 5m, 2h, 7d")] });
    if (duration > 2419200000) return void interaction.editReply({ embeds: [errorEmbed("Too Long", "Maximum timeout is 28 days.")] });
    const member = interaction.guild!.members.cache.get(target.id);
    if (!member) return void interaction.editReply({ embeds: [errorEmbed("Error", "Member not found.")] });
    if (!canModerate(interaction.member as any, member)) return void interaction.editReply({ embeds: [errorEmbed("Permission Error", "You cannot moderate this member.")] });
    await member.timeout(duration, reason).catch(() => {});
    const caseId = await getNextCaseId(interaction.guild!.id);
    await Case.create({ guildId: interaction.guild!.id, caseId, type: "timeout", userId: target.id, moderatorId: interaction.user.id, reason, duration, expiresAt: new Date(Date.now() + duration) });
    await sendLog(interaction.client, interaction.guild!.id, "moderation", createModerationLog("Timeout", target.id, interaction.user.id, reason, { Duration: msToTime(duration) }));
    await interaction.editReply({ embeds: [successEmbed("Timed Out", `**${target.tag}** has been timed out for **${msToTime(duration)}**.\nReason: ${reason}`)] });
  },
};

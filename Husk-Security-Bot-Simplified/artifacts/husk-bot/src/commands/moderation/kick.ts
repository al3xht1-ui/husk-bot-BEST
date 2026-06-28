import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { Case, getNextCaseId } from "../../models/Case.js";
import { canModerate } from "../../utils/permissions.js";
import { sendLog, createModerationLog } from "../../utils/logger.js";

export default {
  data: new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Kick a member from the server")
    .addUserOption(o => o.setName("user").setDescription("User to kick").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason for kick"))
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user", true);
    const reason = interaction.options.getString("reason") ?? "No reason provided";
    const member = interaction.guild!.members.cache.get(target.id);
    if (!member) return void interaction.editReply({ embeds: [errorEmbed("Error", "Member not found in server.")] });
    if (!canModerate(interaction.member as any, member)) return void interaction.editReply({ embeds: [errorEmbed("Permission Error", "You cannot moderate this member.")] });
    if (!member.kickable) return void interaction.editReply({ embeds: [errorEmbed("Permission Error", "I cannot kick this member.")] });
    await member.kick(reason).catch(() => {});
    const caseId = await getNextCaseId(interaction.guild!.id);
    await Case.create({ guildId: interaction.guild!.id, caseId, type: "kick", userId: target.id, moderatorId: interaction.user.id, reason });
    await sendLog(interaction.client, interaction.guild!.id, "moderation", createModerationLog("Kick", target.id, interaction.user.id, reason));
    await interaction.editReply({ embeds: [successEmbed("Kicked", `**${target.tag}** has been kicked.\nReason: ${reason}`)] });
  },
};

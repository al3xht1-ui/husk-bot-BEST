import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { Case, getNextCaseId } from "../../models/Case.js";
import { sendLog, createModerationLog } from "../../utils/logger.js";

export default {
  data: new SlashCommandBuilder()
    .setName("untimeout")
    .setDescription("Remove timeout from a member")
    .addUserOption(o => o.setName("user").setDescription("User").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user", true);
    const reason = interaction.options.getString("reason") ?? "No reason provided";
    const member = interaction.guild!.members.cache.get(target.id);
    if (!member) return void interaction.editReply({ embeds: [errorEmbed("Error", "Member not found.")] });
    await member.timeout(null, reason).catch(() => {});
    const caseId = await getNextCaseId(interaction.guild!.id);
    await Case.create({ guildId: interaction.guild!.id, caseId, type: "unmute", userId: target.id, moderatorId: interaction.user.id, reason });
    await sendLog(interaction.client, interaction.guild!.id, "moderation", createModerationLog("Untimeout", target.id, interaction.user.id, reason));
    await interaction.editReply({ embeds: [successEmbed("Timeout Removed", `**${target.tag}**'s timeout has been removed.`)] });
  },
};

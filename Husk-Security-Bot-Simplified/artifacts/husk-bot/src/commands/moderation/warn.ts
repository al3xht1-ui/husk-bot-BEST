import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { Case, getNextCaseId } from "../../models/Case.js";
import { sendLog, createModerationLog } from "../../utils/logger.js";

export default {
  data: new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Warn a member")
    .addUserOption(o => o.setName("user").setDescription("User to warn").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user", true);
    const reason = interaction.options.getString("reason", true);
    const caseId = await getNextCaseId(interaction.guild!.id);
    await Case.create({ guildId: interaction.guild!.id, caseId, type: "warn", userId: target.id, moderatorId: interaction.user.id, reason });
    const warnCount = await Case.countDocuments({ guildId: interaction.guild!.id, userId: target.id, type: "warn", active: true });
    await target.send({ embeds: [errorEmbed(`Warning in ${interaction.guild!.name}`, `You have been warned for: ${reason}\nTotal warnings: ${warnCount}`)] }).catch(() => {});
    await sendLog(interaction.client, interaction.guild!.id, "moderation", createModerationLog("Warn", target.id, interaction.user.id, reason));
    await interaction.editReply({ embeds: [successEmbed("Warned", `**${target.tag}** has been warned. (Case #${caseId})\nTotal warnings: **${warnCount}**`)] });
  },
};

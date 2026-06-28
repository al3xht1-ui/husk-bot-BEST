import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { Case } from "../../models/Case.js";

export default {
  data: new SlashCommandBuilder()
    .setName("unwarn")
    .setDescription("Remove a warning from a member")
    .addIntegerOption(o => o.setName("case_id").setDescription("Case ID to remove").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const caseId = interaction.options.getInteger("case_id", true);
    const c = await Case.findOne({ guildId: interaction.guild!.id, caseId, type: "warn" });
    if (!c) return void interaction.editReply({ embeds: [errorEmbed("Not Found", `Case #${caseId} not found.`)] });
    c.active = false;
    await c.save();
    await interaction.editReply({ embeds: [successEmbed("Warning Removed", `Warning **#${caseId}** has been removed.`)] });
  },
};

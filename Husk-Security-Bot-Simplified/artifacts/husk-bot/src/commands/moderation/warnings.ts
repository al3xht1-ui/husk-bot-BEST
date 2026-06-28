import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { errorEmbed } from "../../utils/embeds.js";
import { Case } from "../../models/Case.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("warnings")
    .setDescription("View warnings for a member")
    .addUserOption(o => o.setName("user").setDescription("User to check").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user", true);
    const cases = await Case.find({ guildId: interaction.guild!.id, userId: target.id, type: "warn", active: true }).sort({ createdAt: -1 });
    if (cases.length === 0) return void interaction.editReply({ embeds: [errorEmbed("No Warnings", `**${target.tag}** has no active warnings.`)] });
    const embed = new EmbedBuilder()
      .setColor(config.colors.warning)
      .setTitle(`Warnings for ${target.tag}`)
      .setDescription(cases.map(c => `**Case #${c.caseId}** — <t:${Math.floor(c.createdAt.getTime() / 1000)}:R>\nReason: ${c.reason}\nModerator: <@${c.moderatorId}>`).join("\n\n"))
      .setFooter({ text: `${cases.length} active warning(s)` })
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
  },
};

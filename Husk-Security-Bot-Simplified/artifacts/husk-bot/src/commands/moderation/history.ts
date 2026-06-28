import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { Case } from "../../models/Case.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("history")
    .setDescription("View moderation history for a user")
    .addUserOption(o => o.setName("user").setDescription("User to check").setRequired(true))
    .addIntegerOption(o => o.setName("page").setDescription("Page number").setMinValue(1))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user", true);
    const page = (interaction.options.getInteger("page") ?? 1) - 1;
    const perPage = 5;
    const cases = await Case.find({ guildId: interaction.guild!.id, userId: target.id }).sort({ createdAt: -1 }).skip(page * perPage).limit(perPage);
    const total = await Case.countDocuments({ guildId: interaction.guild!.id, userId: target.id });
    const embed = new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle(`Moderation History: ${target.tag}`)
      .setThumbnail(target.displayAvatarURL())
      .setDescription(cases.length === 0 ? "No moderation history." : cases.map(c =>
        `**Case #${c.caseId}** — \`${c.type.toUpperCase()}\` — <t:${Math.floor(c.createdAt.getTime() / 1000)}:R>\nReason: ${c.reason}\nMod: <@${c.moderatorId}>`
      ).join("\n\n"))
      .setFooter({ text: `Total cases: ${total} | Page ${page + 1} of ${Math.ceil(total / perPage) || 1}` })
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
  },
};

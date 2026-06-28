import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { Case } from "../../models/Case.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("cases")
    .setDescription("View all moderation cases")
    .addIntegerOption(o => o.setName("page").setDescription("Page number").setMinValue(1))
    .addStringOption(o => o.setName("type").setDescription("Filter by type").addChoices(
      { name: "Ban", value: "ban" }, { name: "Kick", value: "kick" },
      { name: "Timeout", value: "timeout" }, { name: "Warn", value: "warn" }
    ))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const page = (interaction.options.getInteger("page") ?? 1) - 1;
    const type = interaction.options.getString("type");
    const perPage = 5;
    const query: any = { guildId: interaction.guild!.id };
    if (type) query.type = type;
    const cases = await Case.find(query).sort({ caseId: -1 }).skip(page * perPage).limit(perPage);
    const total = await Case.countDocuments(query);
    const embed = new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle(`Moderation Cases${type ? ` (${type})` : ""}`)
      .setDescription(cases.length === 0 ? "No cases found." : cases.map(c =>
        `**#${c.caseId}** \`${c.type.toUpperCase()}\` <@${c.userId}> — <t:${Math.floor(c.createdAt.getTime() / 1000)}:R>\n${c.reason}`
      ).join("\n\n"))
      .setFooter({ text: `Total: ${total} | Page ${page + 1}/${Math.ceil(total / perPage) || 1}` })
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
  },
};

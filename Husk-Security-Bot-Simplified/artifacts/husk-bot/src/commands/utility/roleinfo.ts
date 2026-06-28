import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("roleinfo")
    .setDescription("Get information about a role")
    .addRoleOption(o => o.setName("role").setDescription("Role to check").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const role = interaction.options.getRole("role", true) as any;
    const memberCount = interaction.guild!.members.cache.filter(m => m.roles.cache.has(role.id)).size;
    const embed = new EmbedBuilder()
      .setColor(role.color || config.colors.primary)
      .setTitle(`Role Info: ${role.name}`)
      .addFields(
        { name: "ID", value: role.id, inline: true },
        { name: "Color", value: role.hexColor, inline: true },
        { name: "Members", value: String(memberCount), inline: true },
        { name: "Position", value: String(role.position), inline: true },
        { name: "Hoisted", value: role.hoist ? "Yes" : "No", inline: true },
        { name: "Mentionable", value: role.mentionable ? "Yes" : "No", inline: true },
        { name: "Managed", value: role.managed ? "Yes" : "No", inline: true },
        { name: "Created", value: `<t:${Math.floor(role.createdTimestamp / 1000)}:R>`, inline: true },
      )
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
  },
};

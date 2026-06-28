import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("autorole")
    .setDescription("Manage autoroles")
    .addSubcommand(s => s.setName("add").setDescription("Add an autorole")
      .addRoleOption(o => o.setName("role").setDescription("Role to auto-assign").setRequired(true))
      .addStringOption(o => o.setName("type").setDescription("Who gets it").addChoices(
        { name: "Members", value: "members" }, { name: "Bots", value: "bots" }
      )))
    .addSubcommand(s => s.setName("remove").setDescription("Remove an autorole")
      .addRoleOption(o => o.setName("role").setDescription("Role to remove").setRequired(true)))
    .addSubcommand(s => s.setName("list").setDescription("List autoroles"))
    .addSubcommand(s => s.setName("enable").setDescription("Enable autorole"))
    .addSubcommand(s => s.setName("disable").setDescription("Disable autorole"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guild = await getGuild(interaction.guild!.id);

    if (sub === "add") {
      const role = interaction.options.getRole("role", true);
      const type = interaction.options.getString("type") ?? "members";
      if (type === "bots") {
        if (!guild.autorole.botRoles.includes(role.id)) guild.autorole.botRoles.push(role.id);
      } else {
        if (!guild.autorole.roles.includes(role.id)) guild.autorole.roles.push(role.id);
      }
      guild.autorole.enabled = true;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Autorole Added", `<@&${role.id}> will be given to ${type}.`)] });
    } else if (sub === "remove") {
      const role = interaction.options.getRole("role", true);
      guild.autorole.roles = guild.autorole.roles.filter((r: string) => r !== role.id);
      guild.autorole.botRoles = guild.autorole.botRoles.filter((r: string) => r !== role.id);
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Autorole Removed", `<@&${role.id}> removed.`)] });
    } else if (sub === "list") {
      const ar = guild.autorole;
      const embed = new EmbedBuilder()
        .setColor(config.colors.primary as any)
        .setTitle("Autoroles")
        .addFields(
          { name: "Member Roles", value: ar.roles.length === 0 ? "None" : ar.roles.map((r: string) => `<@&${r}>`).join(", ") },
          { name: "Bot Roles", value: ar.botRoles.length === 0 ? "None" : ar.botRoles.map((r: string) => `<@&${r}>`).join(", ") },
          { name: "Status", value: ar.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
        ).setTimestamp();
      await interaction.editReply({ embeds: [embed] });
    } else if (sub === "enable") {
      guild.autorole.enabled = true; await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Enabled", "Autorole is now enabled.")] });
    } else if (sub === "disable") {
      guild.autorole.enabled = false; await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Disabled", "Autorole is now disabled.")] });
    }
  },
};

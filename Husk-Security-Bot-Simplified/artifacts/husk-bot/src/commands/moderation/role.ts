import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";

export default {
  data: new SlashCommandBuilder()
    .setName("role")
    .setDescription("Add or remove a role from a member")
    .addUserOption(o => o.setName("user").setDescription("User").setRequired(true))
    .addRoleOption(o => o.setName("role").setDescription("Role to add/remove").setRequired(true))
    .addStringOption(o => o.setName("action").setDescription("Action").setRequired(true).addChoices(
      { name: "Add", value: "add" }, { name: "Remove", value: "remove" }
    ))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user", true);
    const role = interaction.options.getRole("role", true);
    const action = interaction.options.getString("action", true);
    const member = interaction.guild!.members.cache.get(target.id);
    if (!member) return void interaction.editReply({ embeds: [errorEmbed("Error", "Member not found.")] });
    if ((role as any).managed) return void interaction.editReply({ embeds: [errorEmbed("Error", "Cannot manage integration-managed roles.")] });
    if (action === "add") {
      await member.roles.add(role.id).catch(() => {});
      await interaction.editReply({ embeds: [successEmbed("Role Added", `<@&${role.id}> added to **${target.tag}**.`)] });
    } else {
      await member.roles.remove(role.id).catch(() => {});
      await interaction.editReply({ embeds: [successEmbed("Role Removed", `<@&${role.id}> removed from **${target.tag}**.`)] });
    }
  },
};

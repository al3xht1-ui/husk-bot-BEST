import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";

export default {
  data: new SlashCommandBuilder()
    .setName("nickname")
    .setDescription("Change a member's nickname")
    .addUserOption(o => o.setName("user").setDescription("User").setRequired(true))
    .addStringOption(o => o.setName("nickname").setDescription("New nickname (leave empty to reset)"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user", true);
    const nickname = interaction.options.getString("nickname") ?? null;
    const member = interaction.guild!.members.cache.get(target.id);
    if (!member) return void interaction.editReply({ embeds: [errorEmbed("Error", "Member not found.")] });
    await member.setNickname(nickname).catch(() => {});
    await interaction.editReply({ embeds: [successEmbed("Nickname Changed", nickname ? `**${target.tag}**'s nickname set to **${nickname}**.` : `**${target.tag}**'s nickname has been reset.`)] });
  },
};

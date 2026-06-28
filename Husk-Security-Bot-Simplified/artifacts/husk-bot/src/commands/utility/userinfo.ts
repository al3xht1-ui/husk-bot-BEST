import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { Case } from "../../models/Case.js";
import { User } from "../../models/User.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("Get information about a user")
    .addUserOption(o => o.setName("user").setDescription("User to check")),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const target = interaction.options.getUser("user") ?? interaction.user;
    const member = interaction.guild!.members.cache.get(target.id) ?? await interaction.guild!.members.fetch(target.id).catch(() => null);
    const cases = await Case.countDocuments({ guildId: interaction.guild!.id, userId: target.id });
    const userData = await User.findOne({ guildId: interaction.guild!.id, userId: target.id });

    const embed = new EmbedBuilder()
      .setColor(member?.displayColor ?? config.colors.primary)
      .setTitle(target.tag)
      .setThumbnail(target.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: "ID", value: target.id, inline: true },
        { name: "Created", value: `<t:${Math.floor(target.createdTimestamp / 1000)}:R>`, inline: true },
        { name: "Bot", value: target.bot ? "Yes" : "No", inline: true },
      );

    if (member) {
      embed.addFields(
        { name: "Joined Server", value: member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : "Unknown", inline: true },
        { name: "Nickname", value: member.nickname ?? "None", inline: true },
        { name: "Roles", value: member.roles.cache.filter(r => r.id !== interaction.guild!.id).map(r => `<@&${r.id}>`).join(", ") || "None" },
        { name: "Mod Cases", value: String(cases), inline: true },
      );
    }

    if (userData) {
      embed.addFields(
        { name: "Level", value: String(userData.level), inline: true },
        { name: "XP", value: String(userData.totalXp), inline: true },
      );
    }
    embed.setTimestamp();
    await interaction.editReply({ embeds: [embed] });
  },
};

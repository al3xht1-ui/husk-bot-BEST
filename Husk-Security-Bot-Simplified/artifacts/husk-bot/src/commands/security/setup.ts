import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("setup")
    .setDescription("View server configuration status")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const guild = await getGuild(interaction.guild!.id);
    const embed = new EmbedBuilder()
      .setColor(config.colors.primary as any)
      .setTitle(`${interaction.guild!.name} — Setup Status`)
      .addFields(
        { name: "🛡️ AntiNuke", value: guild.antinuke.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
        { name: "🤖 AutoMod", value: guild.automod.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
        { name: "📋 Logging", value: Object.values(guild.logChannels).some(Boolean) ? "✅ Configured" : "❌ Not set", inline: true },
        { name: "🎫 Tickets", value: guild.ticketSettings.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
        { name: "👋 Welcome", value: guild.welcome.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
        { name: "✅ Verification", value: guild.verification.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
        { name: "⭐ Leveling", value: guild.leveling.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
        { name: "🌟 Starboard", value: guild.starboard.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
        { name: "🔊 Join-to-Create", value: guild.joinToCreate.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
        { name: "💡 Suggestions", value: guild.suggestions.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
        { name: "🔄 Autorole", value: guild.autorole.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
      )
      .setFooter({ text: "Use individual commands to configure each feature." })
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
  },
};

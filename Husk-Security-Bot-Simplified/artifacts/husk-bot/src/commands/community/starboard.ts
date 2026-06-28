import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { successEmbed } from "../../utils/embeds.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("starboard")
    .setDescription("Configure the starboard")
    .addSubcommand(s => s.setName("setup").setDescription("Setup the starboard")
      .addChannelOption(o => o.setName("channel").setDescription("Starboard channel").setRequired(true))
      .addIntegerOption(o => o.setName("threshold").setDescription("Stars required").setMinValue(1).setMaxValue(50))
      .addStringOption(o => o.setName("emoji").setDescription("Star emoji (default: ⭐)"))
      .addBooleanOption(o => o.setName("selfstar").setDescription("Allow self-stars?")))
    .addSubcommand(s => s.setName("disable").setDescription("Disable starboard"))
    .addSubcommand(s => s.setName("settings").setDescription("View starboard settings"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guild = await getGuild(interaction.guild!.id);

    if (sub === "setup") {
      const channel = interaction.options.getChannel("channel", true);
      const threshold = interaction.options.getInteger("threshold") ?? 3;
      const emoji = interaction.options.getString("emoji") ?? "⭐";
      const selfStar = interaction.options.getBoolean("selfstar") ?? false;
      guild.starboard.enabled = true;
      guild.starboard.channel = channel.id;
      guild.starboard.threshold = threshold;
      guild.starboard.emoji = emoji;
      guild.starboard.selfStar = selfStar;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Starboard Setup", `Channel: <#${channel.id}> | Threshold: ${threshold} ${emoji} | Self-star: ${selfStar ? "Yes" : "No"}`)] });
    } else if (sub === "disable") {
      guild.starboard.enabled = false;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Starboard Disabled", "Starboard has been disabled.")] });
    } else {
      const sb = guild.starboard;
      const embed = new EmbedBuilder()
        .setColor(sb.enabled ? config.colors.success as any : config.colors.error as any)
        .setTitle("Starboard Settings")
        .addFields(
          { name: "Status", value: sb.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
          { name: "Channel", value: sb.channel ? `<#${sb.channel}>` : "Not set", inline: true },
          { name: "Threshold", value: String(sb.threshold), inline: true },
          { name: "Emoji", value: sb.emoji, inline: true },
          { name: "Self-Star", value: sb.selfStar ? "Yes" : "No", inline: true },
        ).setTimestamp();
      await interaction.editReply({ embeds: [embed] });
    }
  },
};

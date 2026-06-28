import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("antinuke")
    .setDescription("Configure AntiNuke protection")
    .addSubcommand(s => s.setName("enable").setDescription("Enable AntiNuke"))
    .addSubcommand(s => s.setName("disable").setDescription("Disable AntiNuke"))
    .addSubcommand(s => s.setName("settings").setDescription("View current settings"))
    .addSubcommand(s => s.setName("punishment").setDescription("Set punishment for violators")
      .addStringOption(o => o.setName("type").setDescription("Punishment type").setRequired(true).addChoices(
        { name: "Ban", value: "ban" }, { name: "Kick", value: "kick" }, { name: "Strip Roles", value: "strip" }
      )))
    .addSubcommand(s => s.setName("whitelist").setDescription("Whitelist/unwhitelist a user")
      .addUserOption(o => o.setName("user").setDescription("User").setRequired(true))
      .addBooleanOption(o => o.setName("add").setDescription("Add (true) or remove (false)").setRequired(true)))
    .addSubcommand(s => s.setName("antiraid").setDescription("Configure anti-raid")
      .addBooleanOption(o => o.setName("enabled").setDescription("Enable/disable").setRequired(true))
      .addIntegerOption(o => o.setName("threshold").setDescription("Joins to trigger").setMinValue(2).setMaxValue(50))
      .addIntegerOption(o => o.setName("interval").setDescription("Time window (seconds)").setMinValue(5).setMaxValue(120))
      .addStringOption(o => o.setName("action").setDescription("Action").addChoices(
        { name: "Kick", value: "kick" }, { name: "Ban", value: "ban" }, { name: "Timeout", value: "timeout" }
      )))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guild = await getGuild(interaction.guild!.id);
    if (interaction.user.id !== interaction.guild!.ownerId) {
      return void interaction.editReply({ embeds: [errorEmbed("Unauthorized", "Only the server owner can configure AntiNuke.")] });
    }

    if (sub === "enable") {
      guild.antinuke.enabled = true;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("AntiNuke Enabled", "AntiNuke protection is now active.")] });
    } else if (sub === "disable") {
      guild.antinuke.enabled = false;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("AntiNuke Disabled", "AntiNuke protection has been disabled.")] });
    } else if (sub === "settings") {
      const an = guild.antinuke;
      const embed = new EmbedBuilder()
        .setColor(an.enabled ? config.colors.success as any : config.colors.error as any)
        .setTitle("AntiNuke Settings")
        .addFields(
          { name: "Status", value: an.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
          { name: "Punishment", value: an.punishmentType, inline: true },
          { name: "Anti-Bot", value: an.antiBot ? "✅" : "❌", inline: true },
          { name: "Anti-Raid", value: an.antiRaid.enabled ? `✅ (${an.antiRaid.joinThreshold} joins/${an.antiRaid.joinInterval}s)` : "❌", inline: true },
          { name: "Whitelisted", value: an.whitelist.length === 0 ? "None" : an.whitelist.map((id: string) => `<@${id}>`).join(", ") },
          { name: "Thresholds", value: `Ban: ${an.thresholds.ban} | Kick: ${an.thresholds.kick} | Ch.Del: ${an.thresholds.channelDelete} | Role.Del: ${an.thresholds.roleDelete}` }
        )
        .setTimestamp();
      await interaction.editReply({ embeds: [embed] });
    } else if (sub === "punishment") {
      const type = interaction.options.getString("type", true) as "ban" | "kick" | "strip";
      guild.antinuke.punishmentType = type;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Punishment Updated", `Violators will be: **${type}**.`)] });
    } else if (sub === "whitelist") {
      const user = interaction.options.getUser("user", true);
      const add = interaction.options.getBoolean("add", true);
      if (add) {
        if (!guild.antinuke.whitelist.includes(user.id)) guild.antinuke.whitelist.push(user.id);
        await guild.save();
        await interaction.editReply({ embeds: [successEmbed("Whitelisted", `${user.tag} added to AntiNuke whitelist.`)] });
      } else {
        guild.antinuke.whitelist = guild.antinuke.whitelist.filter((id: string) => id !== user.id);
        await guild.save();
        await interaction.editReply({ embeds: [successEmbed("Removed", `${user.tag} removed from AntiNuke whitelist.`)] });
      }
    } else if (sub === "antiraid") {
      const enabled = interaction.options.getBoolean("enabled", true);
      guild.antinuke.antiRaid.enabled = enabled;
      const threshold = interaction.options.getInteger("threshold");
      const interval = interaction.options.getInteger("interval");
      const action = interaction.options.getString("action");
      if (threshold) guild.antinuke.antiRaid.joinThreshold = threshold;
      if (interval) guild.antinuke.antiRaid.joinInterval = interval;
      if (action) guild.antinuke.antiRaid.action = action as any;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Anti-Raid Updated", `Anti-Raid ${enabled ? "enabled" : "disabled"}.`)] });
    }
  },
};

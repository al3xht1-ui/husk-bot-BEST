import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { successEmbed } from "../../utils/embeds.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("leveling")
    .setDescription("Configure the leveling system")
    .addSubcommand(s => s.setName("enable").setDescription("Enable leveling"))
    .addSubcommand(s => s.setName("disable").setDescription("Disable leveling"))
    .addSubcommand(s => s.setName("xprate").setDescription("Set XP per message range")
      .addIntegerOption(o => o.setName("min").setDescription("Min XP").setMinValue(1).setMaxValue(100).setRequired(true))
      .addIntegerOption(o => o.setName("max").setDescription("Max XP").setMinValue(1).setMaxValue(100).setRequired(true)))
    .addSubcommand(s => s.setName("cooldown").setDescription("Set XP cooldown (seconds)")
      .addIntegerOption(o => o.setName("seconds").setDescription("Cooldown in seconds").setMinValue(0).setMaxValue(300).setRequired(true)))
    .addSubcommand(s => s.setName("announcechannel").setDescription("Set level-up announcement channel")
      .addChannelOption(o => o.setName("channel").setDescription("Channel")))
    .addSubcommand(s => s.setName("announcetype").setDescription("Set how level-ups are announced")
      .addStringOption(o => o.setName("type").setDescription("Type").setRequired(true).addChoices(
        { name: "Channel", value: "channel" }, { name: "DM", value: "dm" }, { name: "Reply", value: "reply" }
      )))
    .addSubcommand(s => s.setName("addreward").setDescription("Add a role reward")
      .addIntegerOption(o => o.setName("level").setDescription("Level required").setMinValue(1).setRequired(true))
      .addRoleOption(o => o.setName("role").setDescription("Role to reward").setRequired(true)))
    .addSubcommand(s => s.setName("removereward").setDescription("Remove a level reward")
      .addIntegerOption(o => o.setName("level").setDescription("Level to remove").setMinValue(1).setRequired(true)))
    .addSubcommand(s => s.setName("voicexp").setDescription("Enable/disable voice XP")
      .addBooleanOption(o => o.setName("enabled").setDescription("Enable/disable").setRequired(true))
      .addIntegerOption(o => o.setName("per_minute").setDescription("XP per minute in voice").setMinValue(1).setMaxValue(50)))
    .addSubcommand(s => s.setName("settings").setDescription("View leveling settings"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guild = await getGuild(interaction.guild!.id);
    const lv = guild.leveling;

    if (sub === "enable") {
      lv.enabled = true; await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Leveling Enabled", "Leveling system is now active.")] });
    } else if (sub === "disable") {
      lv.enabled = false; await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Leveling Disabled", "Leveling system has been disabled.")] });
    } else if (sub === "xprate") {
      const min = interaction.options.getInteger("min", true);
      const max = interaction.options.getInteger("max", true);
      lv.xpPerMessage = [Math.min(min, max), Math.max(min, max)];
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("XP Rate Set", `XP per message: **${lv.xpPerMessage[0]}-${lv.xpPerMessage[1]}**`)] });
    } else if (sub === "cooldown") {
      lv.xpCooldown = interaction.options.getInteger("seconds", true);
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Cooldown Set", `XP cooldown: **${lv.xpCooldown}s**`)] });
    } else if (sub === "announcechannel") {
      const channel = interaction.options.getChannel("channel");
      lv.announceChannel = channel?.id ?? undefined;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Channel Set", channel ? `Level-up announcements → <#${channel.id}>` : "Using reply mode.")] });
    } else if (sub === "announcetype") {
      lv.announceType = interaction.options.getString("type", true) as any;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Announce Type Set", `Level-ups announced via: **${lv.announceType}**`)] });
    } else if (sub === "addreward") {
      const level = interaction.options.getInteger("level", true);
      const role = interaction.options.getRole("role", true);
      lv.levelRoles = lv.levelRoles.filter((r: any) => r.level !== level);
      lv.levelRoles.push({ level, roleId: role.id });
      lv.levelRoles.sort((a: any, b: any) => a.level - b.level);
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Reward Added", `<@&${role.id}> at level **${level}**.`)] });
    } else if (sub === "removereward") {
      const level = interaction.options.getInteger("level", true);
      lv.levelRoles = lv.levelRoles.filter((r: any) => r.level !== level);
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Reward Removed", `Level ${level} reward removed.`)] });
    } else if (sub === "voicexp") {
      lv.voiceXpEnabled = interaction.options.getBoolean("enabled", true);
      const perMin = interaction.options.getInteger("per_minute");
      if (perMin) lv.voiceXpPerMinute = perMin;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Voice XP", `Voice XP ${lv.voiceXpEnabled ? `enabled (${lv.voiceXpPerMinute}/min)` : "disabled"}.`)] });
    } else {
      const embed = new EmbedBuilder()
        .setColor(lv.enabled ? config.colors.success as any : config.colors.error as any)
        .setTitle("Leveling Settings")
        .addFields(
          { name: "Status", value: lv.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
          { name: "XP Per Message", value: `${lv.xpPerMessage[0]}-${lv.xpPerMessage[1]}`, inline: true },
          { name: "Cooldown", value: `${lv.xpCooldown}s`, inline: true },
          { name: "Announce Type", value: lv.announceType, inline: true },
          { name: "Voice XP", value: lv.voiceXpEnabled ? `✅ (${lv.voiceXpPerMinute}/min)` : "❌", inline: true },
          { name: "Announce Channel", value: lv.announceChannel ? `<#${lv.announceChannel}>` : "None", inline: true },
          { name: "Role Rewards", value: lv.levelRoles.length === 0 ? "None" : lv.levelRoles.map((r: any) => `Level ${r.level}: <@&${r.roleId}>`).join("\n") },
        ).setTimestamp();
      await interaction.editReply({ embeds: [embed] });
    }
  },
};

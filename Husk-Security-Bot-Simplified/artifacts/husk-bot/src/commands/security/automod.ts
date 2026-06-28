import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { successEmbed } from "../../utils/embeds.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("automod")
    .setDescription("Configure AutoMod")
    .addSubcommand(s => s.setName("enable").setDescription("Enable AutoMod"))
    .addSubcommand(s => s.setName("disable").setDescription("Disable AutoMod"))
    .addSubcommand(s => s.setName("settings").setDescription("View AutoMod settings"))
    .addSubcommand(s => s.setName("antispam").setDescription("Toggle anti-spam")
      .addBooleanOption(o => o.setName("enabled").setDescription("Enable/disable").setRequired(true))
      .addIntegerOption(o => o.setName("threshold").setDescription("Messages to trigger"))
      .addIntegerOption(o => o.setName("interval").setDescription("Time window (ms)")))
    .addSubcommand(s => s.setName("antiinvite").setDescription("Toggle anti-invite")
      .addBooleanOption(o => o.setName("enabled").setDescription("Enable/disable").setRequired(true)))
    .addSubcommand(s => s.setName("antilink").setDescription("Toggle anti-link")
      .addBooleanOption(o => o.setName("enabled").setDescription("Enable/disable").setRequired(true)))
    .addSubcommand(s => s.setName("anticaps").setDescription("Toggle anti-caps")
      .addBooleanOption(o => o.setName("enabled").setDescription("Enable/disable").setRequired(true))
      .addIntegerOption(o => o.setName("threshold").setDescription("Caps % threshold (0-100)").setMinValue(10).setMaxValue(100)))
    .addSubcommand(s => s.setName("profanity").setDescription("Toggle profanity filter")
      .addBooleanOption(o => o.setName("enabled").setDescription("Enable/disable").setRequired(true)))
    .addSubcommand(s => s.setName("badword").setDescription("Add/remove a bad word")
      .addStringOption(o => o.setName("word").setDescription("Word").setRequired(true))
      .addBooleanOption(o => o.setName("remove").setDescription("Remove instead")))
    .addSubcommand(s => s.setName("ignorechannel").setDescription("Toggle ignored channel")
      .addChannelOption(o => o.setName("channel").setDescription("Channel").setRequired(true)))
    .addSubcommand(s => s.setName("ignorerole").setDescription("Toggle ignored role")
      .addRoleOption(o => o.setName("role").setDescription("Role").setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guild = await getGuild(interaction.guild!.id);
    const am = guild.automod;

    if (sub === "enable") {
      am.enabled = true; await guild.save();
      await interaction.editReply({ embeds: [successEmbed("AutoMod Enabled", "AutoMod is now active.")] });
    } else if (sub === "disable") {
      am.enabled = false; await guild.save();
      await interaction.editReply({ embeds: [successEmbed("AutoMod Disabled", "AutoMod has been disabled.")] });
    } else if (sub === "settings") {
      const embed = new EmbedBuilder()
        .setColor(am.enabled ? config.colors.success as any : config.colors.error as any)
        .setTitle("AutoMod Settings")
        .addFields(
          { name: "Status", value: am.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
          { name: "Anti-Spam", value: am.antiSpam.enabled ? "✅" : "❌", inline: true },
          { name: "Anti-Invite", value: am.antiInvite.enabled ? "✅" : "❌", inline: true },
          { name: "Anti-Link", value: am.antiLink.enabled ? "✅" : "❌", inline: true },
          { name: "Anti-Caps", value: am.antiCaps.enabled ? `✅ (${am.antiCaps.threshold}%)` : "❌", inline: true },
          { name: "Profanity Filter", value: am.profanityFilter.enabled ? `✅ (${am.profanityFilter.words.length} words)` : "❌", inline: true },
          { name: "Anti-Scam", value: am.antiScam.enabled ? "✅" : "❌", inline: true },
          { name: "Anti-Phishing", value: am.antiPhishing.enabled ? "✅" : "❌", inline: true },
          { name: "Ignored Channels", value: am.ignoredChannels.map((c: string) => `<#${c}>`).join(", ") || "None" },
          { name: "Ignored Roles", value: am.ignoredRoles.map((r: string) => `<@&${r}>`).join(", ") || "None" },
        ).setTimestamp();
      await interaction.editReply({ embeds: [embed] });
    } else if (sub === "antispam") {
      const enabled = interaction.options.getBoolean("enabled", true);
      am.antiSpam.enabled = enabled;
      const threshold = interaction.options.getInteger("threshold");
      const interval = interaction.options.getInteger("interval");
      if (threshold) am.antiSpam.threshold = threshold;
      if (interval) am.antiSpam.interval = interval;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Anti-Spam", `Anti-spam ${enabled ? "enabled" : "disabled"}.`)] });
    } else if (sub === "antiinvite") {
      am.antiInvite.enabled = interaction.options.getBoolean("enabled", true);
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Anti-Invite", `Anti-invite ${am.antiInvite.enabled ? "enabled" : "disabled"}.`)] });
    } else if (sub === "antilink") {
      am.antiLink.enabled = interaction.options.getBoolean("enabled", true);
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Anti-Link", `Anti-link ${am.antiLink.enabled ? "enabled" : "disabled"}.`)] });
    } else if (sub === "anticaps") {
      am.antiCaps.enabled = interaction.options.getBoolean("enabled", true);
      const threshold = interaction.options.getInteger("threshold");
      if (threshold) am.antiCaps.threshold = threshold;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Anti-Caps", `Anti-caps ${am.antiCaps.enabled ? "enabled" : "disabled"}.`)] });
    } else if (sub === "profanity") {
      am.profanityFilter.enabled = interaction.options.getBoolean("enabled", true);
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Profanity Filter", `Profanity filter ${am.profanityFilter.enabled ? "enabled" : "disabled"}.`)] });
    } else if (sub === "badword") {
      const word = interaction.options.getString("word", true).toLowerCase();
      const remove = interaction.options.getBoolean("remove") ?? false;
      if (remove) {
        am.profanityFilter.words = am.profanityFilter.words.filter((w: string) => w !== word);
        await guild.save();
        await interaction.editReply({ embeds: [successEmbed("Removed", `\`${word}\` removed.`)] });
      } else {
        if (!am.profanityFilter.words.includes(word)) { am.profanityFilter.words.push(word); await guild.save(); }
        await interaction.editReply({ embeds: [successEmbed("Added", `\`${word}\` added to filter.`)] });
      }
    } else if (sub === "ignorechannel") {
      const channel = interaction.options.getChannel("channel", true);
      const idx = am.ignoredChannels.indexOf(channel.id);
      if (idx === -1) { am.ignoredChannels.push(channel.id); await guild.save(); await interaction.editReply({ embeds: [successEmbed("Added", `<#${channel.id}> is now ignored.`)] }); }
      else { am.ignoredChannels.splice(idx, 1); await guild.save(); await interaction.editReply({ embeds: [successEmbed("Removed", `<#${channel.id}> is no longer ignored.`)] }); }
    } else if (sub === "ignorerole") {
      const role = interaction.options.getRole("role", true);
      const idx = am.ignoredRoles.indexOf(role.id);
      if (idx === -1) { am.ignoredRoles.push(role.id); await guild.save(); await interaction.editReply({ embeds: [successEmbed("Added", `<@&${role.id}> is now ignored.`)] }); }
      else { am.ignoredRoles.splice(idx, 1); await guild.save(); await interaction.editReply({ embeds: [successEmbed("Removed", `<@&${role.id}> is no longer ignored.`)] }); }
    }
  },
};

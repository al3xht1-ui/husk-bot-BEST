import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("welcome")
    .setDescription("Configure welcome/leave messages")
    .addSubcommand(s => s.setName("setchannel").setDescription("Set welcome channel")
      .addChannelOption(o => o.setName("channel").setDescription("Channel").setRequired(true)))
    .addSubcommand(s => s.setName("setmessage").setDescription("Set welcome message (use {user}, {guild}, {count})")
      .addStringOption(o => o.setName("message").setDescription("Welcome message").setRequired(true)))
    .addSubcommand(s => s.setName("setembed").setDescription("Toggle embed mode")
      .addBooleanOption(o => o.setName("enabled").setDescription("Use embeds?").setRequired(true)))
    .addSubcommand(s => s.setName("leavechannel").setDescription("Set leave channel")
      .addChannelOption(o => o.setName("channel").setDescription("Channel").setRequired(true)))
    .addSubcommand(s => s.setName("leavemessage").setDescription("Set leave message")
      .addStringOption(o => o.setName("message").setDescription("Leave message").setRequired(true)))
    .addSubcommand(s => s.setName("settings").setDescription("View welcome settings"))
    .addSubcommand(s => s.setName("test").setDescription("Test welcome message"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guild = await getGuild(interaction.guild!.id);

    if (sub === "setchannel") {
      const channel = interaction.options.getChannel("channel", true);
      guild.welcome.channel = channel.id;
      guild.welcome.enabled = true;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Welcome Channel Set", `Welcome messages → <#${channel.id}>`)] });
    } else if (sub === "setmessage") {
      const message = interaction.options.getString("message", true);
      guild.welcome.message = message;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Welcome Message Set", `Updated.`)] });
    } else if (sub === "setembed") {
      guild.welcome.embed = interaction.options.getBoolean("enabled", true);
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Embed Mode", `${guild.welcome.embed ? "Enabled" : "Disabled"}.`)] });
    } else if (sub === "leavechannel") {
      const channel = interaction.options.getChannel("channel", true);
      guild.leave.channel = channel.id;
      guild.leave.enabled = true;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Leave Channel Set", `Leave messages → <#${channel.id}>`)] });
    } else if (sub === "leavemessage") {
      guild.leave.message = interaction.options.getString("message", true);
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Leave Message Set", "Updated.")] });
    } else if (sub === "settings") {
      const w = guild.welcome;
      const l = guild.leave;
      const a = guild.autorole;
      const embed = new EmbedBuilder()
        .setColor(config.colors.primary as any)
        .setTitle("Welcome & Leave Settings")
        .addFields(
          { name: "Welcome Enabled", value: w.enabled ? "✅" : "❌", inline: true },
          { name: "Welcome Channel", value: w.channel ? `<#${w.channel}>` : "Not set", inline: true },
          { name: "Embed Mode", value: w.embed ? "Yes" : "No", inline: true },
          { name: "Leave Enabled", value: l.enabled ? "✅" : "❌", inline: true },
          { name: "Leave Channel", value: l.channel ? `<#${l.channel}>` : "Not set", inline: true },
          { name: "Autoroles", value: a.enabled ? (a.roles.length === 0 ? "None" : a.roles.map((r: string) => `<@&${r}>`).join(", ")) : "❌ Disabled" },
        ).setTimestamp();
      await interaction.editReply({ embeds: [embed] });
    } else if (sub === "test") {
      if (!guild.welcome.enabled || !guild.welcome.channel) {
        return void interaction.editReply({ embeds: [errorEmbed("Not Configured", "Set a welcome channel first.")] });
      }
      const { handleWelcome } = await import("../../modules/welcome/index.js");
      const member = interaction.guild!.members.cache.get(interaction.user.id)!;
      await handleWelcome(interaction.client, member);
      await interaction.editReply({ embeds: [successEmbed("Test Sent", "Welcome message test sent!")] });
    }
  },
};

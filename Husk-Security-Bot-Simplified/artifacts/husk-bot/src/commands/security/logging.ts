import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { successEmbed } from "../../utils/embeds.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";

const LOG_TYPES = [
  { name: "Moderation", value: "moderation" },
  { name: "Security", value: "security" },
  { name: "Messages", value: "messages" },
  { name: "Voice", value: "voice" },
  { name: "Members", value: "members" },
  { name: "Roles", value: "roles" },
  { name: "Channels", value: "channels" },
] as const;

type LogKey = "moderation" | "security" | "messages" | "voice" | "members" | "roles" | "channels";

export default {
  data: new SlashCommandBuilder()
    .setName("logging")
    .setDescription("Configure logging channels")
    .addSubcommand(s => s.setName("set").setDescription("Set a log channel")
      .addStringOption(o => o.setName("type").setDescription("Log type").setRequired(true).addChoices(...LOG_TYPES))
      .addChannelOption(o => o.setName("channel").setDescription("Channel").setRequired(true)))
    .addSubcommand(s => s.setName("disable").setDescription("Disable a log type")
      .addStringOption(o => o.setName("type").setDescription("Log type").setRequired(true).addChoices(...LOG_TYPES)))
    .addSubcommand(s => s.setName("settings").setDescription("View log settings"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guild = await getGuild(interaction.guild!.id);

    if (sub === "set") {
      const type = interaction.options.getString("type", true) as LogKey;
      const channel = interaction.options.getChannel("channel", true);
      guild.logChannels[type] = channel.id;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Log Channel Set", `${type} logs → <#${channel.id}>`)] });
    } else if (sub === "disable") {
      const type = interaction.options.getString("type", true) as LogKey;
      guild.logChannels[type] = undefined;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Log Disabled", `${type} logging has been disabled.`)] });
    } else {
      const lc = guild.logChannels;
      const embed = new EmbedBuilder()
        .setColor(config.colors.primary as any)
        .setTitle("Logging Settings")
        .addFields(LOG_TYPES.map(t => ({ name: t.name, value: lc[t.value as LogKey] ? `<#${lc[t.value as LogKey]}>` : "Not set", inline: true })))
        .setTimestamp();
      await interaction.editReply({ embeds: [embed] });
    }
  },
};

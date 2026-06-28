import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, TextChannel } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("verification")
    .setDescription("Configure member verification")
    .addSubcommand(s => s.setName("setup").setDescription("Setup verification")
      .addRoleOption(o => o.setName("role").setDescription("Role to give on verification").setRequired(true))
      .addChannelOption(o => o.setName("channel").setDescription("Verification channel").setRequired(true))
      .addStringOption(o => o.setName("type").setDescription("Verification type").addChoices(
        { name: "Button Click", value: "button" }, { name: "Reaction", value: "reaction" }
      )))
    .addSubcommand(s => s.setName("disable").setDescription("Disable verification"))
    .addSubcommand(s => s.setName("settings").setDescription("View verification settings"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guild = await getGuild(interaction.guild!.id);

    if (sub === "setup") {
      const role = interaction.options.getRole("role", true);
      const channel = interaction.options.getChannel("channel", true);
      const type = (interaction.options.getString("type") ?? "button") as "button" | "reaction";
      guild.verification.enabled = true;
      guild.verification.role = role.id;
      guild.verification.channel = channel.id;
      guild.verification.type = type;
      await guild.save();
      const embed = new EmbedBuilder()
        .setColor(config.colors.primary as any)
        .setTitle("✅ Verification")
        .setDescription("Click the button below to verify yourself and gain access to the server.")
        .setTimestamp();
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId("verify:button").setLabel("Verify Me").setStyle(ButtonStyle.Success).setEmoji("✅"),
      );
      const targetChannel = interaction.guild!.channels.cache.get(channel.id) as TextChannel;
      await targetChannel.send({ embeds: [embed], components: [row] });
      await interaction.editReply({ embeds: [successEmbed("Verification Setup", `Verification panel sent to <#${channel.id}>. Members will receive <@&${role.id}> on verify.`)] });
    } else if (sub === "disable") {
      guild.verification.enabled = false;
      await guild.save();
      await interaction.editReply({ embeds: [successEmbed("Disabled", "Verification system disabled.")] });
    } else {
      const v = guild.verification;
      const embed = new EmbedBuilder()
        .setColor(v.enabled ? config.colors.success as any : config.colors.error as any)
        .setTitle("Verification Settings")
        .addFields(
          { name: "Status", value: v.enabled ? "✅ Enabled" : "❌ Disabled", inline: true },
          { name: "Type", value: v.type, inline: true },
          { name: "Role", value: v.role ? `<@&${v.role}>` : "Not set", inline: true },
          { name: "Channel", value: v.channel ? `<#${v.channel}>` : "Not set", inline: true },
        ).setTimestamp();
      await interaction.editReply({ embeds: [embed] });
    }
  },
};

import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { VoiceChannel } from "../../models/VoiceChannel.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("voice")
    .setDescription("Manage your temporary voice channel")
    .addSubcommand(s => s.setName("name").setDescription("Rename your channel")
      .addStringOption(o => o.setName("name").setDescription("New name").setRequired(true)))
    .addSubcommand(s => s.setName("limit").setDescription("Set user limit")
      .addIntegerOption(o => o.setName("limit").setDescription("Max users (0 = unlimited)").setMinValue(0).setMaxValue(99).setRequired(true)))
    .addSubcommand(s => s.setName("lock").setDescription("Lock/unlock your channel"))
    .addSubcommand(s => s.setName("hide").setDescription("Show/hide your channel"))
    .addSubcommand(s => s.setName("kick").setDescription("Kick a user from your channel")
      .addUserOption(o => o.setName("user").setDescription("User to kick").setRequired(true)))
    .addSubcommand(s => s.setName("transfer").setDescription("Transfer ownership")
      .addUserOption(o => o.setName("user").setDescription("New owner").setRequired(true)))
    .addSubcommand(s => s.setName("info").setDescription("View channel info")),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const vc = await VoiceChannel.findOne({ guildId: interaction.guild!.id, ownerId: interaction.user.id });
    if (!vc && sub !== "info") return void interaction.editReply({ embeds: [errorEmbed("No Channel", "You don't own a temporary voice channel.")] });

    const channel = vc ? interaction.guild!.channels.cache.get(vc.channelId) as any : null;

    if (sub === "name") {
      const name = interaction.options.getString("name", true);
      await channel?.setName(name);
      vc!.name = name; await vc!.save();
      await interaction.editReply({ embeds: [successEmbed("Renamed", `Channel renamed to **${name}**.`)] });
    } else if (sub === "limit") {
      const limit = interaction.options.getInteger("limit", true);
      await channel?.setUserLimit(limit);
      vc!.userLimit = limit; await vc!.save();
      await interaction.editReply({ embeds: [successEmbed("Limit Set", limit === 0 ? "User limit removed." : `User limit set to **${limit}**.`)] });
    } else if (sub === "lock") {
      vc!.locked = !vc!.locked; await vc!.save();
      await channel?.permissionOverwrites.edit(interaction.guild!.id, { Connect: vc!.locked ? false : null });
      await interaction.editReply({ embeds: [successEmbed(vc!.locked ? "Locked" : "Unlocked", `Channel ${vc!.locked ? "locked" : "unlocked"}.`)] });
    } else if (sub === "hide") {
      vc!.hidden = !vc!.hidden; await vc!.save();
      await channel?.permissionOverwrites.edit(interaction.guild!.id, { ViewChannel: vc!.hidden ? false : null });
      await interaction.editReply({ embeds: [successEmbed(vc!.hidden ? "Hidden" : "Visible", `Channel is now ${vc!.hidden ? "hidden" : "visible"}.`)] });
    } else if (sub === "kick") {
      const target = interaction.options.getUser("user", true);
      const member = channel?.members.get(target.id);
      if (!member) return void interaction.editReply({ embeds: [errorEmbed("Not Found", "That user is not in your channel.")] });
      await member.voice.disconnect("Kicked from temp voice channel");
      await interaction.editReply({ embeds: [successEmbed("Kicked", `**${target.tag}** has been kicked from your channel.`)] });
    } else if (sub === "transfer") {
      const target = interaction.options.getUser("user", true);
      vc!.ownerId = target.id; await vc!.save();
      await interaction.editReply({ embeds: [successEmbed("Ownership Transferred", `**${target.tag}** is now the channel owner.`)] });
    } else if (sub === "info") {
      const myVc = await VoiceChannel.findOne({ guildId: interaction.guild!.id, ownerId: interaction.user.id });
      const ch = myVc ? interaction.guild!.channels.cache.get(myVc.channelId) as any : null;
      const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle("Your Voice Channel")
        .setDescription(ch ? `<#${ch.id}>` : "You don't have a temporary voice channel.")
        .addFields(
          ...(myVc ? [
            { name: "Name", value: myVc.name || ch?.name || "Unknown", inline: true },
            { name: "Limit", value: myVc.userLimit === 0 ? "Unlimited" : String(myVc.userLimit), inline: true },
            { name: "Locked", value: myVc.locked ? "Yes" : "No", inline: true },
            { name: "Hidden", value: myVc.hidden ? "Yes" : "No", inline: true },
            { name: "Members", value: String(ch?.members.size ?? 0), inline: true },
          ] : [])
        ).setTimestamp();
      await interaction.editReply({ embeds: [embed] });
    }
  },
};

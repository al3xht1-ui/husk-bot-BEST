import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ChannelType } from "discord.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("Get information about this server"),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const guild = interaction.guild!;
    await guild.fetch();
    const channels = guild.channels.cache;
    const embed = new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle(guild.name)
      .setThumbnail(guild.iconURL({ size: 256 }))
      .addFields(
        { name: "Owner", value: `<@${guild.ownerId}>`, inline: true },
        { name: "Members", value: String(guild.memberCount), inline: true },
        { name: "Created", value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
        { name: "Channels", value: `Text: ${channels.filter(c => c.type === ChannelType.GuildText).size} | Voice: ${channels.filter(c => c.type === ChannelType.GuildVoice).size}`, inline: true },
        { name: "Roles", value: String(guild.roles.cache.size), inline: true },
        { name: "Boost Level", value: String(guild.premiumTier), inline: true },
        { name: "Boosts", value: String(guild.premiumSubscriptionCount ?? 0), inline: true },
        { name: "Verification", value: String(guild.verificationLevel), inline: true },
        { name: "ID", value: guild.id, inline: true },
      )
      .setTimestamp();
    if (guild.description) embed.setDescription(guild.description);
    if (guild.bannerURL()) embed.setImage(guild.bannerURL({ size: 1024 })!);
    await interaction.editReply({ embeds: [embed] });
  },
};

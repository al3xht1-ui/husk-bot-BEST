import { Client, MessageReaction, User, TextChannel, EmbedBuilder, ColorResolvable } from "discord.js";
import { getGuild } from "../../models/Guild.js";
import { Starboard } from "../../models/Starboard.js";
import { config } from "../../config/index.js";

export async function handleStarboard(client: Client, reaction: MessageReaction, user: User): Promise<void> {
  if (!reaction.message.guild) return;
  const guildData = await getGuild(reaction.message.guild.id);
  if (!guildData.starboard.enabled || !guildData.starboard.channel) return;
  if (reaction.emoji.name !== guildData.starboard.emoji && reaction.emoji.toString() !== guildData.starboard.emoji) return;
  if (reaction.message.channelId === guildData.starboard.channel) return;
  if (!guildData.starboard.selfStar && reaction.message.author?.id === user.id) return;

  const message = await reaction.message.fetch().catch(() => null);
  if (!message) return;

  const stars = reaction.count ?? 0;
  if (stars < guildData.starboard.threshold) {
    const existing = await Starboard.findOne({ guildId: reaction.message.guild.id, originalMessageId: message.id });
    if (existing) {
      const sbChannel = client.channels.cache.get(guildData.starboard.channel) as TextChannel | undefined;
      const sbMsg = await sbChannel?.messages.fetch(existing.starboardMessageId).catch(() => null);
      if (sbMsg) {
        const embed = buildStarEmbed(message, stars, guildData.starboard.emoji);
        await sbMsg.edit({ embeds: [embed] }).catch(() => {});
      }
    }
    return;
  }

  const starboardChannel = client.channels.cache.get(guildData.starboard.channel) as TextChannel | undefined;
  if (!starboardChannel) return;

  const existing = await Starboard.findOne({ guildId: reaction.message.guild.id, originalMessageId: message.id });
  if (existing) {
    const sbMsg = await starboardChannel.messages.fetch(existing.starboardMessageId).catch(() => null);
    if (sbMsg) {
      const embed = buildStarEmbed(message, stars, guildData.starboard.emoji);
      await sbMsg.edit({ embeds: [embed] }).catch(() => {});
      existing.stars = reaction.users.cache.map(u => u.id);
      await existing.save();
    }
    return;
  }

  const embed = buildStarEmbed(message, stars, guildData.starboard.emoji);
  const sbMsg = await starboardChannel.send({
    content: `${guildData.starboard.emoji} **${stars}** | <#${message.channelId}>`,
    embeds: [embed],
  });

  await Starboard.create({
    guildId: reaction.message.guild.id,
    originalMessageId: message.id,
    starboardMessageId: sbMsg.id,
    channelId: message.channelId,
    authorId: message.author?.id ?? "unknown",
    stars: reaction.users.cache.map(u => u.id),
  });
}

function buildStarEmbed(message: any, stars: number, emoji: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(0xfee75c as ColorResolvable)
    .setAuthor({ name: message.author?.tag ?? "Unknown", iconURL: message.author?.displayAvatarURL() })
    .setDescription(message.content || null)
    .addFields({ name: "Source", value: `[Jump to message](${message.url})` })
    .setTimestamp(message.createdAt);

  const img = message.attachments?.first()?.url ?? message.embeds?.[0]?.image?.url;
  if (img) embed.setImage(img);

  return embed;
}

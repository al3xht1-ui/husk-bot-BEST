import { Client, Message, GuildMember, TextChannel, EmbedBuilder, ColorResolvable } from "discord.js";
import { getGuild } from "../../models/Guild.js";
import { User, xpForLevel, totalXpForLevel } from "../../models/User.js";
import { config } from "../../config/index.js";

export async function handleXp(message: Message): Promise<void> {
  if (!message.guild || message.author.bot) return;
  const guildData = await getGuild(message.guild.id);
  if (!guildData.leveling.enabled) return;
  if (guildData.leveling.noXpChannels.includes(message.channelId)) return;
  if (message.member?.roles.cache.some(r => guildData.leveling.noXpRoles.includes(r.id))) return;

  let user = await User.findOne({ guildId: message.guild.id, userId: message.author.id });
  if (!user) {
    user = await User.create({ guildId: message.guild.id, userId: message.author.id });
  }

  const now = Date.now();
  const cooldown = guildData.leveling.xpCooldown * 1000;
  if (user.lastXpAt && now - user.lastXpAt.getTime() < cooldown) return;

  const [min, max] = guildData.leveling.xpPerMessage;
  const xpGain = Math.floor(Math.random() * (max - min + 1)) + min;

  user.xp += xpGain;
  user.totalXp += xpGain;
  user.lastXpAt = new Date();

  const neededXp = xpForLevel(user.level);
  if (user.xp >= neededXp) {
    user.xp -= neededXp;
    user.level++;
    await user.save();
    await handleLevelUp(message.client, message.guild.id, message.member!, user.level, message.channel as TextChannel, guildData);
  } else {
    await user.save();
  }
}

async function handleLevelUp(
  client: Client,
  guildId: string,
  member: GuildMember,
  newLevel: number,
  channel: TextChannel,
  guildData: Awaited<ReturnType<typeof getGuild>>
): Promise<void> {
  const embed = new EmbedBuilder()
    .setColor(config.colors.primary as ColorResolvable)
    .setTitle("🎉 Level Up!")
    .setDescription(`${member} has reached **Level ${newLevel}**!`)
    .setThumbnail(member.user.displayAvatarURL())
    .setTimestamp();

  if (guildData.leveling.announceType === "channel" && guildData.leveling.announceChannel) {
    const announceChannel = client.channels.cache.get(guildData.leveling.announceChannel) as TextChannel | undefined;
    if (announceChannel) await announceChannel.send({ embeds: [embed] }).catch(() => {});
  } else if (guildData.leveling.announceType === "reply") {
    await channel.send({ embeds: [embed] }).catch(() => {});
  } else if (guildData.leveling.announceType === "dm") {
    await member.user.send({ embeds: [embed] }).catch(() => {});
  }

  const levelRoles = guildData.leveling.levelRoles.filter(lr => lr.level <= newLevel);
  if (levelRoles.length > 0) {
    if (!guildData.leveling.stackRoles) {
      const oldRoles = guildData.leveling.levelRoles
        .filter(lr => lr.level < newLevel)
        .map(lr => lr.roleId);
      if (oldRoles.length > 0) await member.roles.remove(oldRoles).catch(() => {});
    }
    const newRole = levelRoles[levelRoles.length - 1];
    await member.roles.add(newRole.roleId).catch(() => {});
  }
}

export async function handleVoiceXp(client: Client): Promise<void> {
  for (const [, guild] of client.guilds.cache) {
    try {
      const guildData = await getGuild(guild.id);
      if (!guildData.leveling.enabled || !guildData.leveling.voiceXpEnabled) continue;

      for (const [, channel] of guild.channels.cache) {
        if (channel.type !== 2) continue;
        const members = [...(channel as any).members.values()].filter((m: GuildMember) => !m.user.bot && !m.voice.selfDeaf && !m.voice.serverDeaf);
        if (members.length < 2) continue;

        for (const member of members) {
          if (guildData.leveling.noXpRoles.some((r: string) => member.roles.cache.has(r))) continue;
          let user = await User.findOne({ guildId: guild.id, userId: member.id });
          if (!user) user = await User.create({ guildId: guild.id, userId: member.id });

          user.voiceXp += guildData.leveling.voiceXpPerMinute;
          user.totalXp += guildData.leveling.voiceXpPerMinute;
          user.xp += guildData.leveling.voiceXpPerMinute;

          const neededXp = xpForLevel(user.level);
          if (user.xp >= neededXp) {
            user.xp -= neededXp;
            user.level++;
            await user.save();
            await handleLevelUp(client, guild.id, member, user.level, channel as any, guildData);
          } else {
            await user.save();
          }
        }
      }
    } catch {}
  }
}

import { Client, VoiceState, ChannelType, PermissionFlagsBits, GuildMember } from "discord.js";
import { getGuild } from "../../models/Guild.js";
import { VoiceChannel } from "../../models/VoiceChannel.js";
import { sendLog } from "../../utils/logger.js";
import { createVoiceLog } from "../../utils/logger.js";

export async function handleVoiceStateUpdate(client: Client, oldState: VoiceState, newState: VoiceState): Promise<void> {
  const guildData = await getGuild(newState.guild.id).catch(() => null);
  if (!guildData) return;

  const joined = !oldState.channelId && newState.channelId;
  const left = oldState.channelId && !newState.channelId;
  const moved = oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId;

  if (joined || moved) {
    const logEmbed = createVoiceLog(joined ? "Joined" : "Moved", newState.id, newState.channelId!);
    await sendLog(client, newState.guild.id, "voice", logEmbed);
  }

  if (left) {
    const logEmbed = createVoiceLog("Left", oldState.id, oldState.channelId!);
    await sendLog(client, newState.guild.id, "voice", logEmbed);
  }

  if (guildData.joinToCreate.enabled && guildData.joinToCreate.parentChannel) {
    if (newState.channelId === guildData.joinToCreate.parentChannel) {
      await handleJoinToCreate(client, newState.member!, newState.guild.id, guildData);
    }
  }

  if (oldState.channelId) {
    const vc = await VoiceChannel.findOne({ channelId: oldState.channelId });
    if (vc) {
      const channel = oldState.guild.channels.cache.get(oldState.channelId);
      if (!channel || (channel.type === ChannelType.GuildVoice && channel.members.size === 0)) {
        await VoiceChannel.deleteOne({ channelId: oldState.channelId });
        await channel?.delete("Empty temporary voice channel").catch(() => {});
      }
    }
  }
}

async function handleJoinToCreate(client: Client, member: GuildMember, guildId: string, guildData: any): Promise<void> {
  const guild = member.guild;
  const name = guildData.joinToCreate.nameTemplate
    .replace("{user}", member.displayName)
    .replace("{username}", member.user.username);

  try {
    const channel = await guild.channels.create({
      name,
      type: ChannelType.GuildVoice,
      parent: guildData.joinToCreate.category || guildData.joinToCreate.parentChannel,
      userLimit: guildData.joinToCreate.userLimit || 0,
      bitrate: guildData.joinToCreate.bitrate || 64000,
      permissionOverwrites: [
        {
          id: member.id,
          allow: [
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.MoveMembers,
            PermissionFlagsBits.MuteMembers,
            PermissionFlagsBits.Connect,
            PermissionFlagsBits.Speak,
          ],
        },
        {
          id: client.user!.id,
          allow: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.Connect],
        },
      ],
    });

    await member.voice.setChannel(channel).catch(() => {});

    await VoiceChannel.create({
      guildId,
      channelId: channel.id,
      ownerId: member.id,
      name,
      userLimit: guildData.joinToCreate.userLimit || 0,
    });
  } catch {}
}

export async function setVoiceChannelOwner(channelId: string, newOwnerId: string): Promise<boolean> {
  const vc = await VoiceChannel.findOne({ channelId });
  if (!vc) return false;
  vc.ownerId = newOwnerId;
  await vc.save();
  return true;
}

export async function lockVoiceChannel(client: Client, channelId: string, guildId: string): Promise<boolean> {
  const vc = await VoiceChannel.findOne({ channelId });
  if (!vc) return false;
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return false;
  const channel = guild.channels.cache.get(channelId);
  if (!channel) return false;
  await (channel as any).permissionOverwrites.edit(guild.id, { Connect: false }).catch(() => {});
  vc.locked = true;
  await vc.save();
  return true;
}

export async function unlockVoiceChannel(client: Client, channelId: string, guildId: string): Promise<boolean> {
  const vc = await VoiceChannel.findOne({ channelId });
  if (!vc) return false;
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return false;
  const channel = guild.channels.cache.get(channelId);
  if (!channel) return false;
  await (channel as any).permissionOverwrites.edit(guild.id, { Connect: null }).catch(() => {});
  vc.locked = false;
  await vc.save();
  return true;
}

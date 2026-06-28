import { Client, Guild, GuildAuditLogsEntry, AuditLogEvent, GuildMember, PermissionFlagsBits, TextChannel } from "discord.js";
import { getGuild } from "../../models/Guild.js";
import { SecurityLog } from "../../models/SecurityLog.js";
import { securityEmbed } from "../../utils/embeds.js";
import { sendLog } from "../../utils/logger.js";

const actionCounts = new Map<string, Map<string, { count: number; timer: NodeJS.Timeout }>>();

function trackAction(guildId: string, userId: string, actionType: string, threshold: number, interval: number): boolean {
  const key = `${guildId}:${actionType}`;
  if (!actionCounts.has(key)) actionCounts.set(key, new Map());
  const userMap = actionCounts.get(key)!;

  if (!userMap.has(userId)) {
    userMap.set(userId, {
      count: 1,
      timer: setTimeout(() => userMap.delete(userId), interval * 1000),
    });
    return false;
  }

  const entry = userMap.get(userId)!;
  entry.count++;

  if (entry.count >= threshold) {
    clearTimeout(entry.timer);
    userMap.delete(userId);
    return true;
  }

  return false;
}

async function punish(client: Client, guild: Guild, userId: string, reason: string): Promise<void> {
  try {
    const guildData = await getGuild(guild.id);
    const target = guild.members.cache.get(userId) ?? await guild.members.fetch(userId).catch(() => null);

    const bot = guild.members.cache.get(client.user!.id);
    if (!bot?.permissions.has(PermissionFlagsBits.Administrator)) return;

    switch (guildData.antinuke.punishmentType) {
      case "ban":
        await guild.bans.create(userId, { reason }).catch(() => {});
        break;
      case "kick":
        if (target) await target.kick(reason).catch(() => {});
        break;
      case "strip":
        if (target) {
          const roles = target.roles.cache.filter(r => r.id !== guild.id && r.managed === false);
          await target.roles.remove(roles, reason).catch(() => {});
        }
        break;
    }

    await SecurityLog.create({
      guildId: guild.id,
      type: "ANTINUKE_PUNISH",
      executorId: userId,
      details: { reason, action: guildData.antinuke.punishmentType },
      action: "blocked",
    });

    const embed = securityEmbed("AntiNuke Action", reason, {
      "User": `<@${userId}> (\`${userId}\`)`,
      "Action": guildData.antinuke.punishmentType,
    });
    await sendLog(client, guild.id, "security", embed);
  } catch {}
}

export async function handleAuditLog(
  client: Client,
  entry: GuildAuditLogsEntry,
  guild: Guild
): Promise<void> {
  try {
    const guildData = await getGuild(guild.id);
    if (!guildData.antinuke.enabled) return;

    const executorId = entry.executor?.id;
    if (!executorId) return;

    if (executorId === client.user!.id) return;
    if (guildData.antinuke.whitelist.includes(executorId)) return;

    const bot = guild.members.cache.get(client.user!.id);
    const executor = guild.members.cache.get(executorId);
    if (executor && bot && bot.roles.highest.comparePositionTo(executor.roles.highest) <= 0) return;

    const thresholds = guildData.antinuke.thresholds;

    switch (entry.action) {
      case AuditLogEvent.ChannelDelete:
        if (trackAction(guild.id, executorId, "channelDelete", thresholds.channelDelete, 10)) {
          await punish(client, guild, executorId, `AntiNuke: Mass channel deletion (${thresholds.channelDelete}+ in 10s)`);
        }
        break;

      case AuditLogEvent.ChannelCreate:
        if (trackAction(guild.id, executorId, "channelCreate", thresholds.channelCreate, 10)) {
          await punish(client, guild, executorId, `AntiNuke: Mass channel creation (${thresholds.channelCreate}+ in 10s)`);
        }
        break;

      case AuditLogEvent.RoleDelete:
        if (trackAction(guild.id, executorId, "roleDelete", thresholds.roleDelete, 10)) {
          await punish(client, guild, executorId, `AntiNuke: Mass role deletion (${thresholds.roleDelete}+ in 10s)`);
        }
        break;

      case AuditLogEvent.RoleCreate:
        if (trackAction(guild.id, executorId, "roleCreate", thresholds.roleCreate, 10)) {
          await punish(client, guild, executorId, `AntiNuke: Mass role creation (${thresholds.roleCreate}+ in 10s)`);
        }
        break;

      case AuditLogEvent.MemberBanAdd:
        if (guildData.antinuke.antiMassBan) {
          if (trackAction(guild.id, executorId, "ban", thresholds.ban, 10)) {
            await punish(client, guild, executorId, `AntiNuke: Mass ban (${thresholds.ban}+ in 10s)`);
          }
        }
        break;

      case AuditLogEvent.MemberKick:
        if (guildData.antinuke.antiMassKick) {
          if (trackAction(guild.id, executorId, "kick", thresholds.kick, 10)) {
            await punish(client, guild, executorId, `AntiNuke: Mass kick (${thresholds.kick}+ in 10s)`);
          }
        }
        break;

      case AuditLogEvent.WebhookCreate:
        if (guildData.antinuke.antiWebhook) {
          if (trackAction(guild.id, executorId, "webhookCreate", thresholds.webhookCreate, 10)) {
            const webhooks = await guild.fetchWebhooks().catch(() => null);
            if (webhooks) {
              for (const wh of webhooks.values()) {
                if (wh.owner?.id === executorId) await wh.delete("AntiNuke: Webhook spam").catch(() => {});
              }
            }
            await punish(client, guild, executorId, `AntiNuke: Webhook spam (${thresholds.webhookCreate}+ in 10s)`);
          }
        }
        break;

      case AuditLogEvent.GuildUpdate:
        if (trackAction(guild.id, executorId, "guildUpdate", 3, 30)) {
          await punish(client, guild, executorId, `AntiNuke: Rapid server updates`);
        }
        break;

      case AuditLogEvent.RoleUpdate: {
        const changes = entry.changes;
        const permChange = changes?.find(c => c.key === "permissions");
        if (permChange) {
          const newPerms = BigInt(String(permChange.new ?? 0));
          const dangerousPerms = [
            PermissionFlagsBits.Administrator,
            PermissionFlagsBits.ManageGuild,
            PermissionFlagsBits.BanMembers,
            PermissionFlagsBits.KickMembers,
            PermissionFlagsBits.ManageRoles,
            PermissionFlagsBits.ManageChannels,
          ];
          const hasDangerous = dangerousPerms.some(p => (newPerms & p) === p);
          if (hasDangerous) {
            await punish(client, guild, executorId, `AntiNuke: Permission escalation on role`);
          }
        }
        break;
      }
    }
  } catch {}
}

const recentJoins = new Map<string, { timestamps: number[]; warned: boolean }>();

export async function handleAntiRaid(client: Client, member: GuildMember): Promise<boolean> {
  try {
    const guildData = await getGuild(member.guild.id);
    if (!guildData.antinuke.antiRaid?.enabled) return false;

    const { joinThreshold, joinInterval, action } = guildData.antinuke.antiRaid;
    const guildId = member.guild.id;
    const now = Date.now();
    const windowMs = joinInterval * 1000;

    if (!recentJoins.has(guildId)) recentJoins.set(guildId, { timestamps: [], warned: false });
    const data = recentJoins.get(guildId)!;

    data.timestamps = data.timestamps.filter(t => now - t < windowMs);
    data.timestamps.push(now);

    if (data.timestamps.length >= joinThreshold) {
      const embed = securityEmbed("AntiRaid Triggered",
        `${data.timestamps.length} members joined in ${joinInterval}s. Taking action: **${action}**`);
      await sendLog(client, guildId, "security", embed);

      const recentMembers = [...member.guild.members.cache.values()]
        .filter(m => m.joinedTimestamp && now - m.joinedTimestamp < windowMs);

      for (const m of recentMembers) {
        if (m.id === client.user!.id) continue;
        try {
          if (action === "ban") await m.ban({ reason: "AntiRaid: Raid detected" });
          else if (action === "kick") await m.kick("AntiRaid: Raid detected");
          else if (action === "timeout") await m.timeout(3600000, "AntiRaid: Raid detected");
        } catch {}
      }

      data.timestamps = [];
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

export async function handleAntiBotAdd(client: Client, member: GuildMember): Promise<void> {
  try {
    if (!member.user.bot) return;
    const guildData = await getGuild(member.guild.id);
    if (!guildData.antinuke.antiBot) return;
    if (guildData.antinuke.whitelist.includes(member.id)) return;

    await member.kick("AntiNuke: Unauthorized bot addition").catch(() => {});

    const embed = securityEmbed("Bot Kicked", `Unauthorized bot **${member.user.tag}** was removed from the server.`, {
      "Bot ID": member.id,
    });
    await sendLog(client, member.guild.id, "security", embed);
  } catch {}
}

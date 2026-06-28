import { Message, GuildMember, TextChannel, PermissionFlagsBits } from "discord.js";
import { getGuild } from "../../models/Guild.js";
import { sendLog } from "../../utils/logger.js";
import { createMessageLog } from "../../utils/logger.js";
import { Case, getNextCaseId } from "../../models/Case.js";

const spamMap = new Map<string, number[]>();
const floodMap = new Map<string, string[]>();
const ghostPingMap = new Map<string, string[]>();

const SCAM_PATTERNS = [
  /discord\.gift(?!\.com)/i,
  /free\s*nitro/i,
  /nitro\s*giveaway/i,
  /discordgift\./i,
  /steamcommunity\.ru/i,
  /dlscord\./i,
];

const PHISHING_DOMAINS = [
  "discordgift.site", "discordnitro.site", "discord-nitro.site",
  "discord.gift.site", "nitropremium.net", "discordsexygirls.com",
  "dlscord.com", "discorcl.com",
];

const INVITE_PATTERN = /discord(?:\.gg|app\.com\/invite|\.com\/invite)\/[a-zA-Z0-9]+/i;
const LINK_PATTERN = /https?:\/\/[^\s]+/i;

export async function handleAutomod(message: Message): Promise<boolean> {
  if (!message.guild || !message.member) return false;
  if (message.author.bot) return false;

  const guildData = await getGuild(message.guild.id);
  if (!guildData.automod.enabled) return false;

  const { automod } = guildData;

  if (automod.ignoredChannels.includes(message.channelId)) return false;
  if (message.member.roles.cache.some(r => automod.ignoredRoles.includes(r.id))) return false;
  if (message.member.permissions.has(PermissionFlagsBits.ManageMessages)) return false;

  const content = message.content;
  const userId = message.author.id;
  const guildId = message.guild.id;

  if (automod.antiSpam.enabled) {
    const key = `${guildId}:${userId}`;
    const now = Date.now();
    const timestamps = spamMap.get(key) ?? [];
    const filtered = timestamps.filter(t => now - t < automod.antiSpam.interval);
    filtered.push(now);
    spamMap.set(key, filtered);

    if (filtered.length >= automod.antiSpam.threshold) {
      spamMap.set(key, []);
      await punishAutomod(message, "spam", "Anti-Spam: Sending messages too quickly");
      return true;
    }
  }

  if (automod.antiFlood.enabled) {
    const key = `${guildId}:${userId}:flood`;
    const now = Date.now();
    const messages = floodMap.get(key) ?? [];
    const filtered = messages.filter(m => {
      const parts = m.split(":");
      return parts.length > 1 && now - parseInt(parts[0]) < automod.antiFlood.interval;
    });
    filtered.push(`${now}:${content.slice(0, 50)}`);
    floodMap.set(key, filtered);

    if (filtered.length >= automod.antiFlood.threshold) {
      floodMap.set(key, []);
      await punishAutomod(message, "flood", "Anti-Flood: Sending too many messages");
      return true;
    }
  }

  if (automod.antiScam.enabled) {
    for (const pattern of SCAM_PATTERNS) {
      if (pattern.test(content)) {
        await punishAutomod(message, "scam", "Auto-Mod: Scam link detected");
        return true;
      }
    }
  }

  if (automod.antiPhishing.enabled) {
    for (const domain of PHISHING_DOMAINS) {
      if (content.toLowerCase().includes(domain)) {
        await punishAutomod(message, "phishing", "Auto-Mod: Phishing link detected");
        return true;
      }
    }
  }

  if (automod.antiInvite.enabled) {
    const match = INVITE_PATTERN.exec(content);
    if (match) {
      const code = match[0].split("/").pop()!;
      if (!automod.antiInvite.whitelist.includes(code)) {
        await punishAutomod(message, "invite", "Auto-Mod: Discord invite link");
        return true;
      }
    }
  }

  if (automod.antiLink.enabled) {
    const match = LINK_PATTERN.exec(content);
    if (match) {
      const url = new URL(match[0]).hostname.replace("www.", "");
      if (!automod.antiLink.whitelist.some(w => url.includes(w))) {
        await punishAutomod(message, "link", "Auto-Mod: Unauthorized link");
        return true;
      }
    }
  }

  if (automod.antiCaps.enabled && content.length > 10) {
    const caps = content.replace(/[^A-Z]/g, "").length;
    const ratio = (caps / content.length) * 100;
    if (ratio >= automod.antiCaps.threshold) {
      await punishAutomod(message, "caps", "Auto-Mod: Excessive capitals");
      return true;
    }
  }

  if (automod.profanityFilter.enabled && automod.profanityFilter.words.length > 0) {
    const lower = content.toLowerCase();
    for (const word of automod.profanityFilter.words) {
      if (lower.includes(word.toLowerCase())) {
        await punishAutomod(message, "profanity", "Auto-Mod: Profanity detected");
        return true;
      }
    }
  }

  if (automod.antiGhostPing.enabled) {
    const mentions = message.mentions.users;
    if (mentions.size > 0) {
      const key = `${guildId}:${message.id}`;
      ghostPingMap.set(key, [...mentions.keys()]);
      setTimeout(() => ghostPingMap.delete(key), 30000);
    }
  }

  return false;
}

export async function handleGhostPing(message: Message): Promise<void> {
  if (!message.guild || !message.author.bot) {
    const guildData = await getGuild(message.guild!.id).catch(() => null);
    if (!guildData?.automod.antiGhostPing.enabled) return;
    const key = `${message.guild!.id}:${message.id}`;
    const mentions = ghostPingMap.get(key);
    if (mentions && mentions.length > 0) {
      const channel = message.channel as TextChannel;
      await channel.send({
        content: `⚠️ **Ghost Ping Detected!** ${message.author} deleted a message mentioning: ${mentions.map(id => `<@${id}>`).join(", ")}`,
      }).catch(() => {});
      ghostPingMap.delete(key);
    }
  }
}

async function punishAutomod(message: Message, violationType: string, reason: string): Promise<void> {
  try {
    await message.delete().catch(() => {});

    const guildData = await getGuild(message.guild!.id);
    const logEmbed = createMessageLog("Deleted (AutoMod)", message.author.id, message.channelId, message.content);
    logEmbed.addFields({ name: "Violation", value: violationType, inline: true });

    await sendLog(message.client, message.guild!.id, "messages", logEmbed);

    const caseId = await getNextCaseId(message.guild!.id);
    await Case.create({
      guildId: message.guild!.id,
      caseId,
      type: "warn",
      userId: message.author.id,
      moderatorId: message.client.user!.id,
      reason,
    });

    const warns = await Case.countDocuments({
      guildId: message.guild!.id,
      userId: message.author.id,
      type: "warn",
      active: true,
    });

    const member = message.member!;
    if (warns >= 7 && member.bannable) {
      await member.ban({ reason: `AutoMod: ${warns} automod violations` }).catch(() => {});
    } else if (warns >= 5) {
      await member.timeout(1800000, `AutoMod: ${warns} violations`).catch(() => {});
    } else if (warns >= 3) {
      await member.timeout(300000, `AutoMod: ${warns} violations`).catch(() => {});
    }
  } catch {}
}

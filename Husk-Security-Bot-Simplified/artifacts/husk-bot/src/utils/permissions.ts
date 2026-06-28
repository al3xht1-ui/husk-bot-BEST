import { GuildMember, PermissionFlagsBits, PermissionsBitField } from "discord.js";
import { getGuild } from "../models/Guild.js";

export async function isWhitelisted(guildId: string, userId: string): Promise<boolean> {
  const guild = await getGuild(guildId);
  return guild.antinuke.whitelist.includes(userId);
}

export function hasHigherRole(executor: GuildMember, target: GuildMember): boolean {
  return executor.roles.highest.comparePositionTo(target.roles.highest) > 0;
}

export function canModerate(executor: GuildMember, target: GuildMember): boolean {
  if (target.id === target.guild.ownerId) return false;
  if (executor.id === executor.guild.ownerId) return true;
  return hasHigherRole(executor, target);
}

export function isModerator(member: GuildMember): boolean {
  return (
    member.permissions.has(PermissionFlagsBits.ModerateMembers) ||
    member.permissions.has(PermissionFlagsBits.BanMembers) ||
    member.permissions.has(PermissionFlagsBits.KickMembers) ||
    member.permissions.has(PermissionFlagsBits.ManageGuild)
  );
}

export function isAdmin(member: GuildMember): boolean {
  return member.permissions.has(PermissionFlagsBits.Administrator);
}

export function missingPermissions(member: GuildMember, perms: bigint[]): string[] {
  const missing: string[] = [];
  for (const perm of perms) {
    if (!member.permissions.has(perm)) {
      const name = Object.entries(PermissionFlagsBits).find(([, v]) => v === perm)?.[0] ?? String(perm);
      missing.push(name);
    }
  }
  return missing;
}

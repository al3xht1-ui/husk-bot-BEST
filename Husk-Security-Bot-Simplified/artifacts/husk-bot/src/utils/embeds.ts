import { EmbedBuilder, ColorResolvable } from "discord.js";
import { config } from "../config/index.js";

export function successEmbed(title: string, description?: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(config.colors.success as ColorResolvable)
    .setTitle(`${config.emojis.success} ${title}`);
  if (description) embed.setDescription(description);
  embed.setTimestamp();
  return embed;
}

export function errorEmbed(title: string, description?: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(config.colors.error as ColorResolvable)
    .setTitle(`${config.emojis.error} ${title}`);
  if (description) embed.setDescription(description);
  embed.setTimestamp();
  return embed;
}

export function warningEmbed(title: string, description?: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(config.colors.warning as ColorResolvable)
    .setTitle(`${config.emojis.warning} ${title}`);
  if (description) embed.setDescription(description);
  embed.setTimestamp();
  return embed;
}

export function infoEmbed(title: string, description?: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(config.colors.info as ColorResolvable)
    .setTitle(`${config.emojis.info} ${title}`);
  if (description) embed.setDescription(description);
  embed.setTimestamp();
  return embed;
}

export function modEmbed(action: string, user: { tag: string; id: string }, moderator: { tag: string }, reason: string, extras?: Record<string, string>): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(config.colors.primary as ColorResolvable)
    .setTitle(`${config.emojis.mod} ${action}`)
    .addFields(
      { name: "User", value: `${user.tag} (\`${user.id}\`)`, inline: true },
      { name: "Moderator", value: moderator.tag, inline: true },
      { name: "Reason", value: reason }
    )
    .setTimestamp();
  if (extras) {
    for (const [k, v] of Object.entries(extras)) {
      embed.addFields({ name: k, value: v, inline: true });
    }
  }
  return embed;
}

export function securityEmbed(type: string, description: string, extras?: Record<string, string>): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(config.colors.security as ColorResolvable)
    .setTitle(`${config.emojis.shield} Security Alert: ${type}`)
    .setDescription(description)
    .setTimestamp();
  if (extras) {
    for (const [k, v] of Object.entries(extras)) {
      embed.addFields({ name: k, value: v, inline: true });
    }
  }
  return embed;
}

export function paginate(items: string[], perPage = 10): string[][] {
  const pages: string[][] = [];
  for (let i = 0; i < items.length; i += perPage) {
    pages.push(items.slice(i, i + perPage));
  }
  return pages;
}

export function msToTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}d ${h % 24}h ${m % 60}m`;
  if (h > 0) return `${h}h ${m % 60}m ${s % 60}s`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

export function parseDuration(input: string): number | null {
  const match = input.match(/^(\d+)(s|m|h|d|w)$/i);
  if (!match) return null;
  const val = parseInt(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = { s: 1000, m: 60000, h: 3600000, d: 86400000, w: 604800000 };
  return val * multipliers[unit];
}

import { Client, GuildMember, TextChannel, EmbedBuilder, ColorResolvable } from "discord.js";
import { getGuild } from "../../models/Guild.js";
import { config } from "../../config/index.js";
import { sendLog } from "../../utils/logger.js";
import { createMemberLog } from "../../utils/logger.js";

function interpolate(template: string, member: GuildMember): string {
  return template
    .replace(/{user}/gi, `<@${member.id}>`)
    .replace(/{username}/gi, member.user.username)
    .replace(/{tag}/gi, member.user.tag)
    .replace(/{guild}/gi, member.guild.name)
    .replace(/{count}/gi, String(member.guild.memberCount))
    .replace(/{mention}/gi, `<@${member.id}>`);
}

export async function handleWelcome(client: Client, member: GuildMember): Promise<void> {
  const guildData = await getGuild(member.guild.id);

  if (guildData.welcome.enabled && guildData.welcome.channel) {
    const channel = member.guild.channels.cache.get(guildData.welcome.channel) as TextChannel | undefined;
    if (channel) {
      const message = interpolate(guildData.welcome.message ?? "Welcome {user} to {guild}! You are member #{count}.", member);
      if (guildData.welcome.embed) {
        const embed = new EmbedBuilder()
          .setColor((guildData.welcome.embedColor ?? config.colors.primary) as ColorResolvable)
          .setTitle("Welcome!")
          .setDescription(message)
          .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
          .setFooter({ text: member.guild.name, iconURL: member.guild.iconURL() ?? undefined })
          .setTimestamp();
        if (guildData.welcome.embedImage) embed.setImage(guildData.welcome.embedImage);
        await channel.send({ embeds: [embed] }).catch(() => {});
      } else {
        await channel.send({ content: message }).catch(() => {});
      }
    }
  }

  if (guildData.welcome.dmEnabled && guildData.welcome.dmMessage) {
    const dmMsg = interpolate(guildData.welcome.dmMessage, member);
    await member.user.send({ content: dmMsg }).catch(() => {});
  }

  if (guildData.autorole.enabled) {
    const rolesToAdd = member.user.bot ? guildData.autorole.botRoles : guildData.autorole.roles;
    for (const roleId of rolesToAdd) {
      await member.roles.add(roleId, "Autorole").catch(() => {});
    }
  }

  const logEmbed = createMemberLog("Joined", member.id, member.user.tag, {
    "Account Age": `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`,
    "Member Count": String(member.guild.memberCount),
  });
  await sendLog(client, member.guild.id, "members", logEmbed);
}

export async function handleLeave(client: Client, member: GuildMember): Promise<void> {
  const guildData = await getGuild(member.guild.id);

  if (guildData.leave.enabled && guildData.leave.channel) {
    const channel = member.guild.channels.cache.get(guildData.leave.channel) as TextChannel | undefined;
    if (channel) {
      const message = interpolate(guildData.leave.message ?? "{user} has left {guild}. We now have {count} members.", member);
      await channel.send({ content: message }).catch(() => {});
    }
  }

  const logEmbed = createMemberLog("Left", member.id, member.user.tag, {
    "Joined": member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : "Unknown",
  });
  await sendLog(client, member.guild.id, "members", logEmbed);
}

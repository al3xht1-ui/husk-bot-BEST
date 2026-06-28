import { MessageReaction, User } from "discord.js";
import { handleStarboard } from "../modules/starboard/index.js";
import { ReactionRole } from "../models/ReactionRole.js";

export default {
  name: "messageReactionAdd",
  async execute(reaction: MessageReaction, user: User): Promise<void> {
    if (user.bot) return;
    if (reaction.partial) await reaction.fetch().catch(() => {});
    if (reaction.message.partial) await reaction.message.fetch().catch(() => {});
    if (!reaction.message.guild) return;

    await handleStarboard(reaction.client, reaction, user);
    await handleReactionRole(reaction, user, true);
  },
};

async function handleReactionRole(reaction: MessageReaction, user: User, add: boolean): Promise<void> {
  const guild = reaction.message.guild!;
  const rr = await ReactionRole.findOne({ guildId: guild.id, messageId: reaction.message.id });
  if (!rr) return;

  const emoji = reaction.emoji.id ?? reaction.emoji.name ?? "";
  const pair = rr.pairs.find(p => p.emoji === emoji || p.emoji === reaction.emoji.toString());
  if (!pair) return;

  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!member) return;

  if (rr.type === "unique" && add) {
    for (const p of rr.pairs) {
      if (p.roleId !== pair.roleId && member.roles.cache.has(p.roleId)) {
        await member.roles.remove(p.roleId).catch(() => {});
        const msgReaction = reaction.message.reactions.cache.find(r => r.emoji.name === p.emoji || r.emoji.id === p.emoji);
        await msgReaction?.users.remove(user.id).catch(() => {});
      }
    }
  }

  if (add) {
    await member.roles.add(pair.roleId).catch(() => {});
  } else {
    await member.roles.remove(pair.roleId).catch(() => {});
  }
}

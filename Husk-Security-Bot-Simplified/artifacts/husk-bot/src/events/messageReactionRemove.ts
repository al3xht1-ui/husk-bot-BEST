import { MessageReaction, User } from "discord.js";
import { ReactionRole } from "../models/ReactionRole.js";

export default {
  name: "messageReactionRemove",
  async execute(reaction: MessageReaction, user: User): Promise<void> {
    if (user.bot) return;
    if (reaction.partial) await reaction.fetch().catch(() => {});
    if (!reaction.message.guild) return;
    const guild = reaction.message.guild!;
    const rr = await ReactionRole.findOne({ guildId: guild.id, messageId: reaction.message.id });
    if (!rr) return;
    const emoji = reaction.emoji.id ?? reaction.emoji.name ?? "";
    const pair = rr.pairs.find(p => p.emoji === emoji || p.emoji === reaction.emoji.toString());
    if (!pair) return;
    const member = await guild.members.fetch(user.id).catch(() => null);
    if (!member) return;
    await member.roles.remove(pair.roleId).catch(() => {});
  },
};

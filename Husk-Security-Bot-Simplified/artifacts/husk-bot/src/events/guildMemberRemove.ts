import { GuildMember, PartialGuildMember } from "discord.js";
import { handleLeave } from "../modules/welcome/index.js";

export default {
  name: "guildMemberRemove",
  async execute(member: GuildMember | PartialGuildMember): Promise<void> {
    if (member.partial) return;
    await handleLeave(member.client, member as GuildMember);
  },
};

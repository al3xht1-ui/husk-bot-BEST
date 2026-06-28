import { GuildMember } from "discord.js";
import { handleWelcome } from "../modules/welcome/index.js";
import { handleAntiRaid, handleAntiBotAdd } from "../modules/antinuke/index.js";

export default {
  name: "guildMemberAdd",
  async execute(member: GuildMember): Promise<void> {
    await handleAntiBotAdd(member.client, member);
    const raided = await handleAntiRaid(member.client, member);
    if (!raided) await handleWelcome(member.client, member);
  },
};

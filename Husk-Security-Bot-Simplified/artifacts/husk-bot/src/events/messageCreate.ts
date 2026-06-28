import { Message } from "discord.js";
import { handleAutomod } from "../modules/automod/index.js";
import { handleXp } from "../modules/leveling/index.js";

export default {
  name: "messageCreate",
  async execute(message: Message): Promise<void> {
    if (message.author.bot || !message.guild) return;
    const blocked = await handleAutomod(message);
    if (!blocked) await handleXp(message);
  },
};

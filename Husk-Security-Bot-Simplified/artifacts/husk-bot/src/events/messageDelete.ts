import { Message } from "discord.js";
import { logMessageDelete } from "../modules/logging/index.js";
import { handleGhostPing } from "../modules/automod/index.js";

export default {
  name: "messageDelete",
  async execute(message: Message): Promise<void> {
    if (message.author?.bot || !message.guild) return;
    await logMessageDelete(message.client, message);
    await handleGhostPing(message);
  },
};

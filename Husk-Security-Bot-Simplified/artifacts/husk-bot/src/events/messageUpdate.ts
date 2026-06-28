import { Message } from "discord.js";
import { logMessageEdit } from "../modules/logging/index.js";

export default {
  name: "messageUpdate",
  async execute(oldMsg: Message, newMsg: Message): Promise<void> {
    if (newMsg.author?.bot || !newMsg.guild) return;
    await logMessageEdit(newMsg.client, oldMsg, newMsg);
  },
};

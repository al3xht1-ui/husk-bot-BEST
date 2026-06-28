import { GuildChannel } from "discord.js";
import { logChannelDelete } from "../modules/logging/index.js";
export default {
  name: "channelDelete",
  async execute(channel: GuildChannel): Promise<void> {
    await logChannelDelete(channel.client, channel);
  },
};

import { GuildChannel } from "discord.js";
import { logChannelCreate } from "../modules/logging/index.js";
export default {
  name: "channelCreate",
  async execute(channel: GuildChannel): Promise<void> {
    await logChannelCreate(channel.client, channel);
  },
};

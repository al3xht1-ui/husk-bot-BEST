import { GuildChannel } from "discord.js";
import { logChannelUpdate } from "../modules/logging/index.js";
export default {
  name: "channelUpdate",
  async execute(oldChannel: GuildChannel, newChannel: GuildChannel): Promise<void> {
    await logChannelUpdate(newChannel.client, oldChannel, newChannel);
  },
};

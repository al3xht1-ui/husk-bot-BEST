import { GuildAuditLogsEntry, Guild } from "discord.js";
import { handleAuditLog } from "../modules/antinuke/index.js";

export default {
  name: "guildAuditLogEntryCreate",
  async execute(entry: GuildAuditLogsEntry, guild: Guild): Promise<void> {
    await handleAuditLog(guild.client, entry, guild);
  },
};

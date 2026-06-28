import { Client, ActivityType } from "discord.js";
import { CommandHandler } from "../handlers/CommandHandler.js";
import { checkActiveGiveaways } from "../modules/giveaways/index.js";
import { handleVoiceXp } from "../modules/leveling/index.js";
import cron from "node-cron";

export default {
  name: "ready",
  once: true,
  async execute(client: Client): Promise<void> {
    console.log(`✅ Husk is online as ${client.user?.tag}`);

    client.user?.setPresence({
      activities: [{ name: `${client.guilds.cache.size} servers | /help`, type: ActivityType.Watching }],
      status: "online",
    });

    const handler = new CommandHandler();
    await handler.loadCommands(client);
    await handler.deployCommands();

    cron.schedule("* * * * *", async () => {
      await checkActiveGiveaways(client);
    });

    cron.schedule("* * * * *", async () => {
      await handleVoiceXp(client);
    });

    cron.schedule("* * * * *", async () => {
      await checkReminders(client);
    });
  },
};

async function checkReminders(client: Client): Promise<void> {
  const { User } = await import("../models/User.js");
  const now = new Date();
  const users = await User.find({ "reminders.remindAt": { $lte: now } });
  for (const user of users) {
    const due = user.reminders.filter(r => r.remindAt <= now);
    for (const reminder of due) {
      try {
        const discordUser = await client.users.fetch(user.userId).catch(() => null);
        if (discordUser) {
          await discordUser.send({ content: `⏰ **Reminder:** ${reminder.message}` }).catch(() => {});
        }
      } catch {}
    }
    user.reminders = user.reminders.filter(r => r.remindAt > now);
    await user.save();
  }
}

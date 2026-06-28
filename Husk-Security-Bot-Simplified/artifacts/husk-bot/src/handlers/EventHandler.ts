import { Client } from "discord.js";
import { readdirSync, statSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

export interface Event {
  name: string;
  once?: boolean;
  execute: (...args: any[]) => Promise<void>;
}

export class EventHandler {
  async loadEvents(client: Client): Promise<void> {
    const __dirname = dirname(fileURLToPath(import.meta.url));
    const eventsPath = join(__dirname, "../events");
    for (const file of readdirSync(eventsPath)) {
      const full = join(eventsPath, file);
      if (!file.endsWith(".js") || statSync(full).isDirectory()) continue;
      try {
        const mod = await import(`file://${full}`);
        const event: Event = mod.default ?? mod;
        if (!event?.name) continue;
        if (event.once) {
          client.once(event.name, (...args) => event.execute(...args));
        } else {
          client.on(event.name, (...args) => event.execute(...args));
        }
      } catch (e) {
        console.error(`Failed to load event ${file}:`, e);
      }
    }
  }
}

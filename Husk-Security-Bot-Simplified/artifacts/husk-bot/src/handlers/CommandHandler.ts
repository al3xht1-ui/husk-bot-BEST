import { Client, Collection, REST, Routes } from "discord.js";
import { readdirSync, statSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { config } from "../config/index.js";

export interface Command {
  data: { name: string; toJSON: () => unknown };
  execute: (interaction: any) => Promise<void>;
  autocomplete?: (interaction: any) => Promise<void>;
}

export class CommandHandler {
  public commands = new Collection<string, Command>();

  async loadCommands(client: Client): Promise<void> {
    const __dirname = dirname(fileURLToPath(import.meta.url));
    const commandsPath = join(__dirname, "../commands");
    const load = async (dir: string) => {
      for (const file of readdirSync(dir)) {
        const full = join(dir, file);
        if (statSync(full).isDirectory()) {
          await load(full);
        } else if (file.endsWith(".js")) {
          try {
            const mod = await import(`file://${full}`);
            const cmd: Command = mod.default ?? mod;
            if (cmd?.data && cmd?.execute) {
              this.commands.set(cmd.data.name, cmd);
              (client as any).commands = this.commands;
            }
          } catch (e) {
            console.error(`Failed to load ${full}:`, e);
          }
        }
      }
    };
    await load(commandsPath);
    console.log(`Loaded ${this.commands.size} commands`);
  }

  async deployCommands(): Promise<void> {
    const rest = new REST().setToken(config.token);
    const commands = [...this.commands.values()].map(c => c.data.toJSON());
    await rest.put(Routes.applicationCommands(config.clientId), { body: commands });
    console.log(`Deployed ${commands.length} commands`);
  }
}

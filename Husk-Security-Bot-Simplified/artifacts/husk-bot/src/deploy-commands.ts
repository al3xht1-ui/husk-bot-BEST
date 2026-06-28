import { REST, Routes } from "discord.js";
import { readdirSync, statSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { config } from "./config/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

async function deployCommands() {
  const commands: unknown[] = [];
  const commandsPath = join(__dirname, "commands");

  const load = async (dir: string) => {
    for (const file of readdirSync(dir)) {
      const full = join(dir, file);
      if (statSync(full).isDirectory()) {
        await load(full);
      } else if (file.endsWith(".js")) {
        try {
          const mod = await import(`file://${full}`);
          const cmd = mod.default ?? mod;
          if (cmd?.data) commands.push(cmd.data.toJSON());
        } catch (e) {
          console.error(`Failed to load ${full}:`, e);
        }
      }
    }
  };

  await load(commandsPath);

  const rest = new REST().setToken(config.token);
  console.log(`Deploying ${commands.length} commands...`);
  await rest.put(Routes.applicationCommands(config.clientId), { body: commands });
  console.log(`✅ Deployed ${commands.length} slash commands globally`);
}

deployCommands().catch(console.error);

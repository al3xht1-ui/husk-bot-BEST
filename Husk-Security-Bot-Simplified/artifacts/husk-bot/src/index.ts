import { Client, GatewayIntentBits, Partials } from "discord.js";
import mongoose from "mongoose";
import { config } from "./config/index.js";
import { EventHandler } from "./handlers/EventHandler.js";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildWebhooks,
    GatewayIntentBits.GuildScheduledEvents,
    GatewayIntentBits.GuildMessageTyping,
  ],
  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.Reaction,
    Partials.User,
    Partials.GuildMember,
  ],
});

async function connectMongo(retries = 3): Promise<void> {
  for (let i = 0; i < retries; i++) {
    try {
      await mongoose.connect(config.mongoUri, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 30000,
        tls: config.mongoUri.includes("mongodb+srv") || config.mongoUri.includes("ssl=true"),
      });
      console.log("✅ MongoDB connected");
      return;
    } catch (err: any) {
      console.error(`MongoDB connection attempt ${i + 1} failed:`, err.message);
      if (i < retries - 1) {
        console.log(`Retrying in 5s...`);
        await new Promise(r => setTimeout(r, 5000));
      }
    }
  }
  console.error("❌ MongoDB connection failed after all retries.");
  console.error("  → If using MongoDB Atlas, ensure 0.0.0.0/0 is in your Network Access allow-list.");
  console.error("  → Bot will now exit. Fix the database connection and restart.");
  process.exit(1);
}

async function main() {
  if (!config.token) { console.error("❌ DISCORD_BOT_TOKEN is not set"); process.exit(1); }
  if (!config.clientId) { console.error("❌ DISCORD_CLIENT_ID is not set"); process.exit(1); }
  if (!config.mongoUri) { console.error("❌ MONGODB_URI is not set"); process.exit(1); }

  console.log("🔗 Connecting to MongoDB...");
  await connectMongo();

  const eventHandler = new EventHandler();
  await eventHandler.loadEvents(client);

  console.log("🔐 Logging in to Discord...");
  await client.login(config.token);
}

process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection:", err);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
});

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});

import { Client, TextChannel, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, ColorResolvable } from "discord.js";
import { Giveaway } from "../../models/Giveaway.js";
import { config } from "../../config/index.js";

export async function createGiveaway(
  client: Client,
  channelId: string,
  guildId: string,
  hostId: string,
  prize: string,
  duration: number,
  winnersCount: number,
  description?: string,
  requirements?: { roles: string[]; minLevel?: number }
): Promise<string | null> {
  const channel = client.channels.cache.get(channelId) as TextChannel | undefined;
  if (!channel) return null;

  const endsAt = new Date(Date.now() + duration);

  const embed = buildGiveawayEmbed(prize, description ?? "", hostId, winnersCount, endsAt, 0, requirements?.roles ?? []);

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("giveaway:enter").setLabel("🎉 Enter").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("giveaway:entries").setLabel("Entries: 0").setStyle(ButtonStyle.Secondary).setDisabled(true),
  );

  const msg = await channel.send({ embeds: [embed], components: [row] });

  await Giveaway.create({
    guildId,
    channelId,
    messageId: msg.id,
    hostId,
    prize,
    description,
    winnersCount,
    requirements: requirements ?? { roles: [] },
    endsAt,
  });

  setTimeout(() => endGiveaway(client, msg.id), duration);

  return msg.id;
}

export async function endGiveaway(client: Client, messageId: string): Promise<void> {
  const giveaway = await Giveaway.findOne({ messageId, ended: false });
  if (!giveaway) return;

  giveaway.ended = true;
  await giveaway.save();

  const channel = client.channels.cache.get(giveaway.channelId) as TextChannel | undefined;
  if (!channel) return;

  const entries = giveaway.entries;
  if (entries.length === 0) {
    const embed = new EmbedBuilder()
      .setColor(config.colors.error as ColorResolvable)
      .setTitle(`🎉 Giveaway Ended: ${giveaway.prize}`)
      .setDescription("No valid entries. No winner was drawn.")
      .setTimestamp();
    await channel.messages.fetch(messageId).then(m => m.edit({ embeds: [embed], components: [] })).catch(() => {});
    return;
  }

  const shuffled = [...entries].sort(() => Math.random() - 0.5);
  const winners = shuffled.slice(0, Math.min(giveaway.winnersCount, shuffled.length));
  giveaway.winners = winners;
  await giveaway.save();

  const winnersText = winners.map(w => `<@${w}>`).join(", ");

  const embed = new EmbedBuilder()
    .setColor(config.colors.success as ColorResolvable)
    .setTitle(`🎉 Giveaway Ended: ${giveaway.prize}`)
    .setDescription(`**Winner(s):** ${winnersText}\n**Entries:** ${entries.length}\n**Host:** <@${giveaway.hostId}>`)
    .setTimestamp();

  await channel.messages.fetch(messageId).then(m => m.edit({ embeds: [embed], components: [] })).catch(() => {});
  await channel.send({ content: `🎉 Congratulations ${winnersText}! You won **${giveaway.prize}**!` });
}

export async function rerollGiveaway(client: Client, messageId: string, count = 1): Promise<string[]> {
  const giveaway = await Giveaway.findOne({ messageId, ended: true });
  if (!giveaway || giveaway.entries.length === 0) return [];

  const previous = new Set(giveaway.winners);
  const eligible = giveaway.entries.filter(e => !previous.has(e));
  const pool = eligible.length > 0 ? eligible : giveaway.entries;

  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const newWinners = shuffled.slice(0, Math.min(count, shuffled.length));
  giveaway.winners = [...giveaway.winners, ...newWinners];
  await giveaway.save();

  const channel = client.channels.cache.get(giveaway.channelId) as TextChannel | undefined;
  if (channel) {
    await channel.send({ content: `🎉 Reroll! New winner(s): ${newWinners.map(w => `<@${w}>`).join(", ")} for **${giveaway.prize}**!` });
  }

  return newWinners;
}

export async function checkActiveGiveaways(client: Client): Promise<void> {
  const active = await Giveaway.find({ ended: false, endsAt: { $lte: new Date() } });
  for (const giveaway of active) {
    await endGiveaway(client, giveaway.messageId);
  }
}

function buildGiveawayEmbed(
  prize: string, description: string, hostId: string,
  winners: number, endsAt: Date, entries: number, requiredRoles: string[]
): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(config.colors.primary as ColorResolvable)
    .setTitle(`🎉 Giveaway: ${prize}`)
    .setDescription(description || "\u200b")
    .addFields(
      { name: "Winners", value: String(winners), inline: true },
      { name: "Entries", value: String(entries), inline: true },
      { name: "Ends", value: `<t:${Math.floor(endsAt.getTime() / 1000)}:R>`, inline: true },
      { name: "Hosted By", value: `<@${hostId}>`, inline: true },
    )
    .setTimestamp(endsAt);
  if (requiredRoles.length > 0) {
    embed.addFields({ name: "Required Roles", value: requiredRoles.map(r => `<@&${r}>`).join(", ") });
  }
  return embed;
}

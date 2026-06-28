import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, TextChannel } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";

export default {
  data: new SlashCommandBuilder()
    .setName("purge")
    .setDescription("Delete multiple messages")
    .addIntegerOption(o => o.setName("amount").setDescription("Number of messages to delete (1-100)").setRequired(true).setMinValue(1).setMaxValue(100))
    .addUserOption(o => o.setName("user").setDescription("Only delete messages from this user"))
    .addStringOption(o => o.setName("filter").setDescription("Filter: contains, links, invites, bots").addChoices(
      { name: "All", value: "all" },
      { name: "Bots", value: "bots" },
      { name: "Links", value: "links" },
      { name: "Invites", value: "invites" }
    ))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const amount = interaction.options.getInteger("amount", true);
    const targetUser = interaction.options.getUser("user");
    const filter = interaction.options.getString("filter") ?? "all";
    const channel = interaction.channel as TextChannel;

    let messages = await channel.messages.fetch({ limit: 100 });
    if (targetUser) messages = messages.filter(m => m.author.id === targetUser.id);
    if (filter === "bots") messages = messages.filter(m => m.author.bot);
    if (filter === "links") messages = messages.filter(m => /https?:\/\//.test(m.content));
    if (filter === "invites") messages = messages.filter(m => /discord\.gg\//.test(m.content));
    messages = messages.first(amount) as any;

    const twoWeeksAgo = Date.now() - 1209600000;
    const deletable = [...(messages as any).values()].filter((m: any) => m.createdTimestamp > twoWeeksAgo);
    if (deletable.length === 0) return void interaction.editReply({ embeds: [errorEmbed("Error", "No messages to delete (messages must be less than 2 weeks old).")] });

    const deleted = await channel.bulkDelete(deletable, true).catch(() => null);
    await interaction.editReply({ embeds: [successEmbed("Purged", `Deleted **${deleted?.size ?? 0}** messages.`)] });
  },
};

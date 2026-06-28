import { SlashCommandBuilder, PermissionFlagsBits, ChatInputCommandInteraction, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, TextChannel } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { ReactionRole } from "../../models/ReactionRole.js";
import { config } from "../../config/index.js";

export default {
  data: new SlashCommandBuilder()
    .setName("reactionrole")
    .setDescription("Manage reaction roles (button-based)")
    .addSubcommand(s => s.setName("create").setDescription("Create a reaction role message")
      .addChannelOption(o => o.setName("channel").setDescription("Channel").setRequired(true))
      .addStringOption(o => o.setName("title").setDescription("Embed title").setRequired(true))
      .addStringOption(o => o.setName("description").setDescription("Embed description")))
    .addSubcommand(s => s.setName("add").setDescription("Add a role button to a message")
      .addStringOption(o => o.setName("message_id").setDescription("Message ID").setRequired(true))
      .addRoleOption(o => o.setName("role").setDescription("Role").setRequired(true))
      .addStringOption(o => o.setName("label").setDescription("Button label").setRequired(true))
      .addStringOption(o => o.setName("emoji").setDescription("Button emoji")))
    .addSubcommand(s => s.setName("remove").setDescription("Remove a role button")
      .addStringOption(o => o.setName("message_id").setDescription("Message ID").setRequired(true))
      .addRoleOption(o => o.setName("role").setDescription("Role").setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();

    if (sub === "create") {
      const channel = interaction.options.getChannel("channel", true);
      const title = interaction.options.getString("title", true);
      const description = interaction.options.getString("description") ?? "Select roles below:";
      const embed = new EmbedBuilder().setColor(config.colors.primary).setTitle(title).setDescription(description).setTimestamp();
      const targetChannel = interaction.guild!.channels.cache.get(channel.id) as TextChannel;
      const msg = await targetChannel.send({ embeds: [embed] });
      await ReactionRole.create({ guildId: interaction.guild!.id, channelId: channel.id, messageId: msg.id, type: "button", roles: [] });
      await interaction.editReply({ embeds: [successEmbed("Created", `Reaction role message created in <#${channel.id}>. Use \`/reactionrole add\` to add roles.`)] });
    } else if (sub === "add") {
      const messageId = interaction.options.getString("message_id", true);
      const role = interaction.options.getRole("role", true);
      const label = interaction.options.getString("label", true);
      const emoji = interaction.options.getString("emoji") ?? undefined;
      const rrDoc = await ReactionRole.findOne({ guildId: interaction.guild!.id, messageId });
      if (!rrDoc) return void interaction.editReply({ embeds: [errorEmbed("Not Found", "Reaction role message not found.")] });
      rrDoc.roles.push({ roleId: role.id, label, emoji });
      await rrDoc.save();
      const channel = interaction.guild!.channels.cache.get(rrDoc.channelId) as TextChannel;
      const msg = await channel.messages.fetch(messageId).catch(() => null);
      if (msg) {
        const rows: ActionRowBuilder<ButtonBuilder>[] = [];
        let row = new ActionRowBuilder<ButtonBuilder>();
        for (let i = 0; i < rrDoc.roles.length; i++) {
          const r = rrDoc.roles[i];
          if (i > 0 && i % 5 === 0) { rows.push(row); row = new ActionRowBuilder<ButtonBuilder>(); }
          const btn = new ButtonBuilder().setCustomId(`rr:${r.roleId}`).setLabel(r.label).setStyle(ButtonStyle.Secondary);
          if (r.emoji) btn.setEmoji(r.emoji);
          row.addComponents(btn);
        }
        rows.push(row);
        await msg.edit({ components: rows });
      }
      await interaction.editReply({ embeds: [successEmbed("Role Added", `<@&${role.id}> button added.`)] });
    } else if (sub === "remove") {
      const messageId = interaction.options.getString("message_id", true);
      const role = interaction.options.getRole("role", true);
      const rrDoc = await ReactionRole.findOne({ guildId: interaction.guild!.id, messageId });
      if (!rrDoc) return void interaction.editReply({ embeds: [errorEmbed("Not Found", "Reaction role message not found.")] });
      rrDoc.roles = rrDoc.roles.filter((r: any) => r.roleId !== role.id);
      await rrDoc.save();
      await interaction.editReply({ embeds: [successEmbed("Role Removed", `<@&${role.id}> button removed.`)] });
    }
  },
};

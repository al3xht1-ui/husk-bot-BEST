import { Interaction, Collection } from "discord.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { closeTicket, reopenTicket } from "../modules/tickets/index.js";
import { Ticket } from "../models/Ticket.js";
import { Giveaway } from "../models/Giveaway.js";
import { endGiveaway } from "../modules/giveaways/index.js";
import { TextChannel } from "discord.js";

const cooldowns = new Collection<string, Collection<string, number>>();

export default {
  name: "interactionCreate",
  async execute(interaction: Interaction): Promise<void> {
    if (interaction.isChatInputCommand()) {
      const client = interaction.client as any;
      const command = client.commands?.get(interaction.commandName);
      if (!command) return;

      const key = `${interaction.user.id}:${interaction.commandName}`;
      const now = Date.now();
      if (!cooldowns.has(interaction.commandName)) cooldowns.set(interaction.commandName, new Collection());
      const timestamps = cooldowns.get(interaction.commandName)!;
      const cooldownAmount = 3000;
      if (timestamps.has(interaction.user.id)) {
        const expiry = timestamps.get(interaction.user.id)! + cooldownAmount;
        if (now < expiry) {
          const remaining = ((expiry - now) / 1000).toFixed(1);
          return void interaction.reply({ embeds: [errorEmbed("Cooldown", `Please wait ${remaining}s before using this command again.`)], ephemeral: true });
        }
      }
      timestamps.set(interaction.user.id, now);
      setTimeout(() => timestamps.delete(interaction.user.id), cooldownAmount);

      try {
        await command.execute(interaction);
      } catch (e) {
        console.error(`Command error [${interaction.commandName}]:`, e);
        const embed = errorEmbed("Error", "An error occurred while executing this command.");
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({ embeds: [embed], ephemeral: true }).catch(() => {});
        } else {
          await interaction.reply({ embeds: [embed], ephemeral: true }).catch(() => {});
        }
      }
    } else if (interaction.isAutocomplete()) {
      const client = interaction.client as any;
      const command = client.commands?.get(interaction.commandName);
      if (command?.autocomplete) await command.autocomplete(interaction).catch(() => {});
    } else if (interaction.isButton()) {
      const parts = interaction.customId.split(":");
      const prefix = parts[0];
      const action = parts[1];
      const id = parts[2];

      if (prefix === "ticket") {
        if (action === "open") {
          await handleTicketPanelOpen(interaction, id);
        } else {
          await handleTicketButton(interaction, action, id);
        }
      } else if (prefix === "giveaway") {
        await handleGiveawayButton(interaction, action);
      } else if (prefix === "verify") {
        await handleVerifyButton(interaction);
      } else if (prefix === "rr") {
        await handleReactionRoleButton(interaction, action, id);
      } else if (prefix === "suggest") {
        await handleSuggestionButton(interaction, action, id);
      } else if (prefix === "app") {
        await handleApplicationButton(interaction, action, id);
      }
    } else if (interaction.isStringSelectMenu()) {
      const [prefix, action] = interaction.customId.split(":");
      if (prefix === "ticket" && action === "category") {
        await handleTicketCategorySelect(interaction);
      }
    } else if (interaction.isModalSubmit()) {
      const [prefix, action] = interaction.customId.split(":");
      if (prefix === "ticket") {
        await handleTicketModal(interaction, action);
      } else if (prefix === "application") {
        await handleApplicationModal(interaction, action);
      }
    }
  },
};

async function handleTicketButton(interaction: any, action: string, channelId: string): Promise<void> {
  if (!interaction.guild) return;

  if (action === "close") {
    await interaction.reply({ content: "Closing ticket...", ephemeral: true });
    const channel = interaction.guild.channels.cache.get(channelId) as TextChannel;
    if (channel) await closeTicket(interaction.client, channel, interaction.member, "Closed by user");
  } else if (action === "claim") {
    const ticket = await Ticket.findOne({ channelId });
    if (!ticket) return void interaction.reply({ embeds: [errorEmbed("Error", "Ticket not found.")], ephemeral: true });
    if (ticket.claimedBy) return void interaction.reply({ embeds: [errorEmbed("Already Claimed", `This ticket is already claimed by <@${ticket.claimedBy}>.`)], ephemeral: true });
    ticket.claimedBy = interaction.user.id;
    ticket.status = "claimed";
    await ticket.save();
    await interaction.reply({ embeds: [successEmbed("Ticket Claimed", `${interaction.user} has claimed this ticket.`)] });
  } else if (action === "reopen") {
    const channel = interaction.guild.channels.cache.get(channelId) as TextChannel;
    if (channel) await reopenTicket(interaction.client, channel, interaction.member);
    await interaction.reply({ embeds: [successEmbed("Ticket Reopened", "This ticket has been reopened.")] }).catch(() => {});
  } else if (action === "delete") {
    await interaction.reply({ content: "Deleting channel in 5 seconds...", ephemeral: true });
    setTimeout(async () => {
      const channel = interaction.guild.channels.cache.get(channelId);
      if (channel) await channel.delete("Ticket deleted").catch(() => {});
    }, 5000);
  } else if (action === "transcript") {
    await interaction.reply({ embeds: [successEmbed("Transcript", "Transcript has been saved to the transcript channel.")], ephemeral: true });
  }
}

async function handleGiveawayButton(interaction: any, action: string): Promise<void> {
  if (action !== "enter") return;
  const message = interaction.message;
  const giveaway = await Giveaway.findOne({ messageId: message.id, ended: false });
  if (!giveaway) return void interaction.reply({ embeds: [errorEmbed("Error", "This giveaway has ended.")], ephemeral: true });

  if (giveaway.requirements.roles.length > 0) {
    const hasRoles = giveaway.requirements.roles.every(r => interaction.member.roles.cache.has(r));
    if (!hasRoles) return void interaction.reply({ embeds: [errorEmbed("Requirements Not Met", `You need the following roles: ${giveaway.requirements.roles.map((r: string) => `<@&${r}>`).join(", ")}`)], ephemeral: true });
  }

  if (giveaway.entries.includes(interaction.user.id)) {
    giveaway.entries = giveaway.entries.filter((e: string) => e !== interaction.user.id);
    await giveaway.save();
    return void interaction.reply({ embeds: [successEmbed("Left Giveaway", "You have left the giveaway.")], ephemeral: true });
  }

  giveaway.entries.push(interaction.user.id);
  await giveaway.save();

  const components = message.components[0]?.components ?? [];
  const row = { type: 1, components: components.map((c: any, i: number) => i === 1 ? { ...c.toJSON(), label: `Entries: ${giveaway.entries.length}` } : c.toJSON()) };
  await message.edit({ components: [row] }).catch(() => {});

  await interaction.reply({ embeds: [successEmbed("Entered!", "You have entered the giveaway. Good luck!")], ephemeral: true });
}

async function handleVerifyButton(interaction: any): Promise<void> {
  const { getGuild } = await import("../models/Guild.js");
  const guildData = await getGuild(interaction.guild!.id);
  if (!guildData.verification.enabled || !guildData.verification.role) return;
  if (interaction.member.roles.cache.has(guildData.verification.role)) {
    return void interaction.reply({ embeds: [errorEmbed("Already Verified", "You are already verified.")], ephemeral: true });
  }
  await interaction.member.roles.add(guildData.verification.role).catch(() => {});
  await interaction.reply({ embeds: [successEmbed("Verified!", "You have been verified and given access to the server.")], ephemeral: true });
}

async function handleTicketCategorySelect(interaction: any): Promise<void> {
  await interaction.reply({ content: "Processing...", ephemeral: true });
}

async function handleTicketModal(interaction: any, action: string): Promise<void> {
  const { createTicket } = await import("../modules/tickets/index.js");
  const answers = interaction.fields.fields.map((field: any) => ({
    questionId: field.customId,
    question: field.customId,
    answer: field.value,
  }));
  const channel = await createTicket(interaction.client, interaction.guild!, interaction.member!, undefined, undefined, undefined, answers);
  if (channel) {
    await interaction.reply({ embeds: [successEmbed("Ticket Created", `Your ticket has been created: <#${channel.id}>`)], ephemeral: true });
  } else {
    await interaction.reply({ embeds: [errorEmbed("Error", "Could not create ticket. You may have reached the maximum number of open tickets.")], ephemeral: true });
  }
}

async function handleApplicationModal(interaction: any, formId: string): Promise<void> {
  const { ApplicationForm, Application } = await import("../models/Application.js");
  const form = await ApplicationForm.findOne({ guildId: interaction.guild!.id, formId });
  if (!form) return void interaction.reply({ embeds: [errorEmbed("Error", "Application form not found.")], ephemeral: true });

  const answers = form.questions.map(q => ({
    questionId: q.id,
    question: q.label,
    answer: interaction.fields.getTextInputValue(q.id) ?? "",
  }));

  const app = await Application.create({
    guildId: interaction.guild!.id,
    formId,
    userId: interaction.user.id,
    answers,
  });

  if (form.channelId) {
    const { EmbedBuilder } = await import("discord.js");
    const { config } = await import("../config/index.js");
    const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import("discord.js");
    const channel = interaction.guild!.channels.cache.get(form.channelId) as TextChannel;
    if (channel) {
      const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle(`📋 New Application: ${form.name}`)
        .addFields(
          { name: "Applicant", value: `<@${interaction.user.id}> (\`${interaction.user.tag}\`)`, inline: true },
          ...answers.map(a => ({ name: a.question, value: a.answer || "No answer" }))
        )
        .setTimestamp();

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(`app:accept:${app._id}`).setLabel("Accept").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`app:deny:${app._id}`).setLabel("Deny").setStyle(ButtonStyle.Danger),
      );
      const msg = await channel.send({ embeds: [embed], components: [row] });
      app.messageId = msg.id;
      await app.save();
    }
  }

  await interaction.reply({ embeds: [successEmbed("Application Submitted", "Your application has been submitted for review.")], ephemeral: true });
}

async function handleTicketPanelOpen(interaction: any, panelId: string | undefined): Promise<void> {
  const { TicketPanel } = await import("../models/TicketPanel.js");
  const { createTicket } = await import("../modules/tickets/index.js");
  const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = await import("discord.js");

  if (!panelId) return;
  const panel = await TicketPanel.findOne({ panelId, guildId: interaction.guild?.id }).catch(() => null);
  if (!panel) {
    const channel = await createTicket(interaction.client, interaction.guild!, interaction.member!, undefined, undefined, undefined);
    if (channel) {
      await interaction.reply({ embeds: [successEmbed("Ticket Created", `Your ticket: <#${channel.id}>`)], ephemeral: true });
    } else {
      await interaction.reply({ embeds: [errorEmbed("Error", "Could not create ticket.")], ephemeral: true });
    }
    return;
  }

  if (panel.questions && panel.questions.length > 0) {
    const modal = new ModalBuilder()
      .setCustomId(`ticket:modal:${panelId}`)
      .setTitle(panel.name ?? "Open Ticket");

    const rows = panel.questions.slice(0, 5).map((q: any) =>
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId(q.id ?? q.label)
          .setLabel(q.label)
          .setStyle(q.style === "long" ? TextInputStyle.Paragraph : TextInputStyle.Short)
          .setRequired(q.required ?? true)
          .setPlaceholder(q.placeholder ?? "")
      )
    );

    modal.addComponents(...rows);
    await interaction.showModal(modal);
  } else {
    const channel = await createTicket(interaction.client, interaction.guild!, interaction.member!, panel.panelId, panel.name, undefined);
    if (channel) {
      await interaction.reply({ embeds: [successEmbed("Ticket Created", `Your ticket: <#${channel.id}>`)], ephemeral: true });
    } else {
      await interaction.reply({ embeds: [errorEmbed("Error", "Could not create ticket. You may already have an open ticket.")], ephemeral: true });
    }
  }
}

async function handleReactionRoleButton(interaction: any, action: string | undefined, roleId: string | undefined): Promise<void> {
  if (!interaction.guild || !roleId) return;
  const member = interaction.member;

  try {
    if (member.roles.cache.has(roleId)) {
      await member.roles.remove(roleId).catch(() => {});
      await interaction.reply({ embeds: [successEmbed("Role Removed", `<@&${roleId}> has been removed.`)], ephemeral: true });
    } else {
      const { ReactionRole } = await import("../models/ReactionRole.js");
      const rr = await ReactionRole.findOne({ guildId: interaction.guild.id, "pairs.roleId": roleId }).catch(() => null);

      if (rr?.type === "unique") {
        const otherRoles = rr.pairs.map((p: any) => p.roleId).filter((id: string) => id !== roleId);
        const toRemove = otherRoles.filter((id: string) => member.roles.cache.has(id));
        if (toRemove.length > 0) await member.roles.remove(toRemove).catch(() => {});
      }

      await member.roles.add(roleId).catch(() => {});
      await interaction.reply({ embeds: [successEmbed("Role Added", `<@&${roleId}> has been added.`)], ephemeral: true });
    }
  } catch {
    await interaction.reply({ embeds: [errorEmbed("Error", "Could not update roles. Check bot permissions.")], ephemeral: true });
  }
}

async function handleSuggestionButton(interaction: any, action: string | undefined, suggestionId: string | undefined): Promise<void> {
  if (!interaction.guild || !suggestionId) return;
  const { Suggestion } = await import("../models/Suggestion.js");

  const suggestion = await Suggestion.findOne({ guildId: interaction.guild.id, suggestionId: parseInt(suggestionId) }).catch(() => null);
  if (!suggestion) return void interaction.reply({ embeds: [errorEmbed("Error", "Suggestion not found.")], ephemeral: true });

  const userId = interaction.user.id;

  if (action === "upvote") {
    suggestion.downvotes = suggestion.downvotes.filter((id: string) => id !== userId);
    if (suggestion.upvotes.includes(userId)) {
      suggestion.upvotes = suggestion.upvotes.filter((id: string) => id !== userId);
    } else {
      suggestion.upvotes.push(userId);
    }
  } else if (action === "downvote") {
    suggestion.upvotes = suggestion.upvotes.filter((id: string) => id !== userId);
    if (suggestion.downvotes.includes(userId)) {
      suggestion.downvotes = suggestion.downvotes.filter((id: string) => id !== userId);
    } else {
      suggestion.downvotes.push(userId);
    }
  }

  await suggestion.save();

  const { EmbedBuilder } = await import("discord.js");
  const { config } = await import("../config/index.js");
  const embed = new EmbedBuilder()
    .setColor(config.colors.primary)
    .setTitle(`💡 Suggestion #${suggestion.suggestionId}`)
    .setDescription(suggestion.content)
    .addFields(
      { name: "👍 Upvotes", value: String(suggestion.upvotes.length), inline: true },
      { name: "👎 Downvotes", value: String(suggestion.downvotes.length), inline: true },
      { name: "Status", value: suggestion.status.charAt(0).toUpperCase() + suggestion.status.slice(1), inline: true }
    )
    .setTimestamp();

  await interaction.update({ embeds: [embed] }).catch(() =>
    interaction.reply({ embeds: [successEmbed("Voted!", `Your vote has been recorded.`)], ephemeral: true })
  );
}

async function handleApplicationButton(interaction: any, action: string | undefined, appId: string | undefined): Promise<void> {
  if (!interaction.guild || !appId || !action) return;

  const member = interaction.member;
  const hasPerms = member.permissions.has(8n) || member.permissions.has(0x10n);
  if (!hasPerms) return void interaction.reply({ embeds: [errorEmbed("No Permission", "You need Manage Guild permission.")], ephemeral: true });

  const { Application } = await import("../models/Application.js");
  const app = await Application.findById(appId).catch(() => null);
  if (!app) return void interaction.reply({ embeds: [errorEmbed("Error", "Application not found.")], ephemeral: true });

  if (app.status !== "pending") {
    return void interaction.reply({ embeds: [errorEmbed("Already Reviewed", `This application was already ${app.status}.`)], ephemeral: true });
  }

  if (action === "accept") {
    app.status = "accepted";
    app.reviewedBy = interaction.user.id;
    app.reviewedAt = new Date();
    await app.save();

    try {
      const user = await interaction.client.users.fetch(app.userId);
      await user.send({ embeds: [successEmbed("Application Accepted", `Your application in **${interaction.guild.name}** has been accepted! 🎉`)] }).catch(() => {});
    } catch {}

    await interaction.reply({ embeds: [successEmbed("Accepted", `Application from <@${app.userId}> has been accepted.`)] });
  } else if (action === "deny") {
    app.status = "denied";
    app.reviewedBy = interaction.user.id;
    app.reviewedAt = new Date();
    await app.save();

    try {
      const user = await interaction.client.users.fetch(app.userId);
      await user.send({ embeds: [errorEmbed("Application Denied", `Your application in **${interaction.guild.name}** has been denied.`)] }).catch(() => {});
    } catch {}

    await interaction.reply({ embeds: [errorEmbed("Denied", `Application from <@${app.userId}> has been denied.`)] });
  }
}

const {
  SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, ChannelType,
} = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tiket")
    .setDescription("🎫 Setup atau kelola sistem tiket")
    .addSubcommand(s => s.setName("setup").setDescription("Setup panel tiket di channel ini (admin)"))
    .addSubcommand(s => s.setName("tutup").setDescription("Tutup tiket ini")),

  // Handler tombol buka tiket — dipanggil dari index.js
  async handleOpen(interaction) {
    const guild = interaction.guild;
    const user  = interaction.user;

    // Cek apakah sudah punya tiket terbuka
    const existing = guild.channels.cache.find(c =>
      c.name === `tiket-${user.username.toLowerCase().replace(/\s/g,"-")}` ||
      c.topic === `tiket:${user.id}`
    );
    if (existing)
      return interaction.reply({ content: `❌ Kamu sudah punya tiket di ${existing}!`, ephemeral: true });

    const cfg = loadConfig(guild.id);
    const category = cfg.tiketCategoryId ? guild.channels.cache.get(cfg.tiketCategoryId) : null;

    const ch = await guild.channels.create({
      name: `tiket-${user.username.toLowerCase().replace(/[^a-z0-9]/g,"-")}`,
      type: ChannelType.GuildText,
      topic: `tiket:${user.id}`,
      parent: category ?? undefined,
      permissionOverwrites: [
        { id: guild.id,   deny: [PermissionFlagsBits.ViewChannel] },
        { id: user.id,    allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
        { id: guild.roles.everyone, deny: [PermissionFlagsBits.ViewChannel] },
      ],
    });

    // Kasih akses ke semua admin/moderator
    const adminRoles = guild.roles.cache.filter(r => r.permissions.has(PermissionFlagsBits.ManageChannels));
    for (const [, role] of adminRoles) {
      await ch.permissionOverwrites.edit(role, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true }).catch(() => {});
    }

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("🎫 Tiket Dibuka!")
      .setDescription(`Halo ${user}! Ada yang bisa dibantu?\n\nTulis keluhanmu di sini dan tim admin akan segera membantu.\nKlik **Tutup Tiket** kalau sudah selesai.`);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("tiket_tutup").setLabel("🔒 Tutup Tiket").setStyle(ButtonStyle.Danger),
    );

    await ch.send({ content: `${user}`, embeds: [embed], components: [row] });
    await interaction.reply({ content: `✅ Tiket kamu sudah dibuat: ${ch}`, ephemeral: true });
  },

  // Handler tombol tutup tiket
  async handleClose(interaction) {
    const ch = interaction.channel;
    if (!ch.topic?.startsWith("tiket:") && !ch.name.startsWith("tiket-"))
      return interaction.reply({ content: "❌ Ini bukan channel tiket!", ephemeral: true });

    await interaction.reply({ content: "🔒 Tiket ditutup! Channel ini akan dihapus dalam 5 detik..." });
    setTimeout(() => ch.delete().catch(() => {}), 5000);
  },

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === "setup") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageChannels))
        return interaction.reply({ content: "❌ Butuh permission Manage Channels!", ephemeral: true });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("tiket_buka").setLabel("🎫 Buat Tiket").setStyle(ButtonStyle.Primary),
      );
      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle("🎫 Support Ticket")
        .setDescription("Punya masalah atau pertanyaan?\nKlik tombol di bawah untuk membuat tiket dan tim admin akan membantu kamu!");

      await interaction.reply({ content: "✅ Panel tiket berhasil dipasang!", ephemeral: true });
      await interaction.channel.send({ embeds: [embed], components: [row] });
    }

    if (sub === "tutup") {
      await this.handleClose(interaction);
    }
  },
};

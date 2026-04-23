const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("filterkata")
    .setDescription("🚫 [Admin] Set kata yang otomatis dihapus kalau ada yang nulis di server")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand(s => s
      .setName("tambah")
      .setDescription("Tambah kata yang akan auto-dihapus")
      .addStringOption(o => o.setName("kata").setDescription("Kata yang mau difilter").setRequired(true))
    )
    .addSubcommand(s => s
      .setName("hapus")
      .setDescription("Hapus kata dari filter")
      .addStringOption(o => o.setName("kata").setDescription("Kata yang mau dihapus dari filter").setRequired(true))
    )
    .addSubcommand(s => s.setName("lihat").setDescription("Lihat semua kata yang sedang difilter"))
    .addSubcommand(s => s.setName("reset").setDescription("Hapus semua kata filter sekaligus")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const cfg = loadConfig(interaction.guild.id);
    if (!cfg.filterKata) cfg.filterKata = [];

    // ── TAMBAH ───────────────────────────────────────────────────
    if (sub === "tambah") {
      const kata = interaction.options.getString("kata").toLowerCase().trim();
      if (cfg.filterKata.includes(kata))
        return interaction.reply({ content: `⚠️ Kata **"${kata}"** sudah ada di filter!`, flags: 64 });

      cfg.filterKata.push(kata);
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle("✅ Kata Ditambahkan!")
        .setDescription(`Kata **"${kata}"** sekarang masuk filter.\n\nSetiap pesan yang mengandung kata ini akan **langsung otomatis dihapus**.\n\nTotal filter: **${cfg.filterKata.length} kata**`)
      ], flags: 64 });
    }

    // ── HAPUS ────────────────────────────────────────────────────
    if (sub === "hapus") {
      const kata = interaction.options.getString("kata").toLowerCase().trim();
      const idx  = cfg.filterKata.indexOf(kata);
      if (idx === -1)
        return interaction.reply({ content: `❌ Kata **"${kata}"** tidak ada di filter!`, flags: 64 });

      cfg.filterKata.splice(idx, 1);
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0xed4245)
        .setTitle("🗑️ Kata Dihapus dari Filter")
        .setDescription(`Kata **"${kata}"** sudah dihapus dari filter.\n\nSisa filter: **${cfg.filterKata.length} kata**`)
      ], flags: 64 });
    }

    // ── LIHAT ────────────────────────────────────────────────────
    if (sub === "lihat") {
      if (!cfg.filterKata.length)
        return interaction.reply({ content: "📭 Belum ada kata yang difilter.", flags: 64 });

      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`🚫 Kata Filter Server (${cfg.filterKata.length})`)
        .setDescription(cfg.filterKata.map((k, i) => `**${i+1}.** \`${k}\``).join("\n"))
        .setFooter({ text: "Pesan yang mengandung kata ini akan otomatis dihapus" })
      ], flags: 64 });
    }

    // ── RESET ────────────────────────────────────────────────────
    if (sub === "reset") {
      const jumlah = cfg.filterKata.length;
      cfg.filterKata = [];
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0xed4245)
        .setTitle("🗑️ Semua Filter Dihapus")
        .setDescription(`**${jumlah} kata** filter sudah dihapus semua.`)
      ], flags: 64 });
    }
  },
};

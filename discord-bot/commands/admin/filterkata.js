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
    .addSubcommand(s => s.setName("reset").setDescription("Hapus semua kata filter sekaligus"))
    .addSubcommand(s => s
      .setName("toggle")
      .setDescription("Aktifkan atau matikan filter kata (daftar kata tetap tersimpan)")
      .addStringOption(o => o.setName("status").setDescription("Mau diaktifkan atau dimatikan?").setRequired(true)
        .addChoices(
          { name: "✅ Aktifkan", value: "on"  },
          { name: "❌ Matikan",  value: "off" },
        ))
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const cfg = loadConfig(interaction.guild.id);
    if (!cfg.filterKata)      cfg.filterKata      = [];
    if (cfg.filterKataAktif === undefined) cfg.filterKataAktif = true;

    // ── TOGGLE ───────────────────────────────────────────────────
    if (sub === "toggle") {
      const status = interaction.options.getString("status");
      cfg.filterKataAktif = (status === "on");
      saveConfig(interaction.guild.id, cfg);

      if (status === "on") {
        return interaction.reply({ embeds: [new EmbedBuilder()
          .setColor(0x57f287)
          .setTitle("✅ Filter Kata Diaktifkan!")
          .setDescription(`Filter kata sekarang **aktif**.\n\n${cfg.filterKata.length ? `**${cfg.filterKata.length} kata** sedang difilter.` : "Belum ada kata di daftar — tambah dengan `/filterkata tambah`."}`)
        ], flags: 64 });
      } else {
        return interaction.reply({ embeds: [new EmbedBuilder()
          .setColor(0xed4245)
          .setTitle("❌ Filter Kata Dimatikan")
          .setDescription(`Filter kata sekarang **nonaktif**.\n\nDaftar **${cfg.filterKata.length} kata** tetap tersimpan, tinggal aktifkan lagi kapanpun.`)
        ], flags: 64 });
      }
    }

    // ── TAMBAH ───────────────────────────────────────────────────
    if (sub === "tambah") {
      const kata = interaction.options.getString("kata").toLowerCase().trim();
      if (cfg.filterKata.includes(kata))
        return interaction.reply({ content: `⚠️ Kata **"${kata}"** sudah ada di filter!`, flags: 64 });

      cfg.filterKata.push(kata);
      saveConfig(interaction.guild.id, cfg);

      const aktifInfo = cfg.filterKataAktif ? "" : "\n\n⚠️ Filter sedang **nonaktif** — aktifkan dulu dengan `/filterkata toggle aktifkan`.";
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle("✅ Kata Ditambahkan!")
        .setDescription(`Kata **"${kata}"** sekarang masuk filter.\n\nSetiap pesan yang mengandung kata ini akan **langsung otomatis dihapus**.\n\nTotal filter: **${cfg.filterKata.length} kata**${aktifInfo}`)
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

      const statusLabel = cfg.filterKataAktif ? "🟢 Aktif" : "🔴 Nonaktif";
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(cfg.filterKataAktif ? 0x5865f2 : 0x99aab5)
        .setTitle(`🚫 Kata Filter Server (${cfg.filterKata.length}) — ${statusLabel}`)
        .setDescription(cfg.filterKata.map((k, i) => `**${i+1}.** \`${k}\``).join("\n"))
        .setFooter({ text: "Pesan yang mengandung kata ini akan otomatis dihapus (jika filter aktif)" })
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

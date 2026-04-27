const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const fs   = require("fs");
const path = require("path");
const GSPATH = path.join(__dirname, "../../data/groupstreak.json");

function loadGS() { try { return JSON.parse(fs.readFileSync(GSPATH, "utf8")); } catch { return {}; } }
function saveGS(d) { fs.writeFileSync(GSPATH, JSON.stringify(d, null, 2)); }

// Update nama channel: 🩶 (abu/mati) / 🔥1 / 🔥2 (oren/aktif) di depan nama asli
async function updateChannelName(channel, gd) {
  if (!channel) return;
  const sudah  = (gd.usersToday || []).length;
  const base   = gd.originalName || "general";
  const prefix = sudah === 0 ? "🩶0" : sudah === 1 ? "🔥1" : "🔥2";
  const newName = `${prefix}・${base}`;
  if (channel.name !== newName) await channel.setName(newName).catch(() => {});
}

module.exports = {
  updateChannelName,

  data: new SlashCommandBuilder()
    .setName("streakgrup")
    .setDescription("🔥 Streak server bareng — minimal 2 orang kirim pesan tiap 24 jam!")
    .setDefaultMemberPermissions(null)
    .addSubcommand(s => s
      .setName("set")
      .setDescription("Set channel yang dipantau untuk streak grup")
      .addChannelOption(o => o.setName("channel").setDescription("Channel yang dipantau").setRequired(true))
    )
    .addSubcommand(s => s.setName("status").setDescription("Lihat status streak server sekarang"))
    .addSubcommand(s => s.setName("reset").setDescription("Reset streak server (Admin)")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const gid = interaction.guild.id;
    const gs  = loadGS();
    if (!gs[gid]) gs[gid] = { channelId: null, streak: 0, lastReset: Date.now(), usersToday: [], active: false };
    const d = gs[gid];

    // ── SET ──────────────────────────────────────────────────────────────────
    if (sub === "set") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content: "❌ Butuh izin Manage Server!", flags: 64 });

      const ch = interaction.options.getChannel("channel");

      // Simpan nama asli channel (hapus prefix lama kalau sudah ada)
      const cleanName = ch.name.replace(/^[🔥💀\d✅·・\s]+/, "").trim() || ch.name;

      d.channelId    = ch.id;
      d.originalName = cleanName;
      d.streak       = 0;
      d.lastReset    = Date.now();
      d.usersToday   = [];
      d.active       = true;
      gs[gid] = d;
      saveGS(gs);

      // Langsung set nama channel ke 💀 (belum ada yang kirim)
      await updateChannelName(ch, d);

      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0xff4500)
        .setTitle("🔥 Streak Grup Aktif!")
        .setDescription(
          `Channel dipantau: ${ch}\n\n` +
          `**Cara kerja:**\n` +
          `> Nama channel otomatis berubah:\n` +
          `> 🩶0・channel = belum ada yang kirim (abu-abu)\n` +
          `> 🔥1・channel = 1 orang sudah kirim (oranye)\n` +
          `> 🔥2・channel = 2 orang sudah kirim → streak aman!\n\n` +
          `> ⏰ Reset otomatis tiap malam jam **23:00**\n\n` +
          `*Cek detail: \`/streakgrup status\`*`
        )
      ] });
    }

    // ── STATUS ───────────────────────────────────────────────────────────────
    if (sub === "status") {
      if (!d.channelId)
        return interaction.reply({ content: "❌ Streak grup belum diset! Admin pakai `/streakgrup set #channel`", flags: 64 });

      const ch      = interaction.guild.channels.cache.get(d.channelId);
      const streak  = d.streak || 0;
      const sudah   = (d.usersToday || []).length;
      const now23   = new Date(); now23.setHours(23, 0, 0, 0);
      const sisaMs  = Math.max(0, now23.getTime() - Date.now());
      const sisaJam = Math.floor(sisaMs / 3600000);
      const sisaMnt = Math.floor((sisaMs % 3600000) / 60000);

      const fireDisplay = sudah === 0 ? "🩶0" : sudah === 1 ? "🔥1" : "🔥2";
      const statusText  = sudah >= 2
        ? "✅ **Aman!** Streak terjaga hari ini"
        : sudah === 1 ? "⚠️ **Butuh 1 orang lagi!**"
        : "❌ **Belum ada yang aktif hari ini!**";

      const milestones = [3, 7, 14, 30, 60, 100];
      const nextMile   = milestones.find(m => m > streak) ?? 100;
      const prevMile   = [...milestones].reverse().find(m => m <= streak) ?? 0;
      const progress   = nextMile === prevMile ? 10 : Math.round(((streak - prevMile) / (nextMile - prevMile)) * 10);
      const bar        = "🔥".repeat(Math.min(progress, 10)) + "⬛".repeat(Math.max(0, 10 - progress));

      const embed = new EmbedBuilder()
        .setColor(sudah >= 2 ? 0xff4500 : sudah === 1 ? 0xfee75c : 0x555555)
        .setTitle(`${fireDisplay}  Streak Server`)
        .setDescription(
          `# 🔥 ${streak} Hari\n\n` +
          `${statusText}\n\n` +
          `**Hari ini:** ${fireDisplay} (${sudah}/2 orang)\n` +
          `**Sisa waktu:** ${sisaJam} jam ${sisaMnt} menit\n\n` +
          `**Menuju ${nextMile} hari:**\n${bar}\n${streak} / ${nextMile}`
        )
        .addFields(
          { name: "📍 Channel dipantau", value: ch ? `${ch}` : "channel dihapus", inline: true },
          { name: "👥 Yang sudah aktif", value: (d.usersToday || []).slice(0, 5).map(id => `<@${id}>`).join("\n") || "Belum ada", inline: true },
        )
        .setFooter({ text: streak > 0 ? "Jangan putus! 💪" : "Yuk mulai streak!" })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // ── RESET ────────────────────────────────────────────────────────────────
    if (sub === "reset") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content: "❌ Butuh izin Manage Server!", flags: 64 });

      d.streak     = 0;
      d.usersToday = [];
      d.lastReset  = Date.now();
      gs[gid] = d;
      saveGS(gs);

      // Update nama channel ke 💀
      const ch = interaction.guild.channels.cache.get(d.channelId);
      await updateChannelName(ch, d);

      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0xed4245)
        .setTitle("💔 Streak Direset!")
        .setDescription("Streak server kembali ke 0.")
      ] });
    }
  },
};

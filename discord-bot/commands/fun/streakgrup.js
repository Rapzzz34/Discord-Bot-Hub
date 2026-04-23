const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const fs   = require("fs");
const path = require("path");
const GSPATH = path.join(__dirname, "../../data/groupstreak.json");

function loadGS() { try { return JSON.parse(fs.readFileSync(GSPATH, "utf8")); } catch { return {}; } }
function saveGS(d) { fs.writeFileSync(GSPATH, JSON.stringify(d, null, 2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("streakgrup")
    .setDescription("🔥 Streak server bareng — minimal 2 orang kirim pesan tiap 24 jam!")
    .addSubcommand(s => s
      .setName("set")
      .setDescription("Set channel yang dipantau untuk streak grup")
      .addChannelOption(o => o.setName("channel").setDescription("Channel yang dipantau").setRequired(true))
    )
    .addSubcommand(s => s.setName("status").setDescription("Lihat status streak server sekarang"))
    .addSubcommand(s => s
      .setName("reset")
      .setDescription("Reset streak server (Admin)")
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    ),

  async execute(interaction) {
    const sub   = interaction.options.getSubcommand();
    const gid   = interaction.guild.id;
    const gs    = loadGS();
    if (!gs[gid]) gs[gid] = { channelId: null, streak: 0, lastReset: Date.now(), usersToday: [], active: false };
    const d = gs[gid];

    // ── SET ──────────────────────────────────────────────────────────────────
    if (sub === "set") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content: "❌ Butuh izin Manage Server!", ephemeral: true });

      const ch = interaction.options.getChannel("channel");
      d.channelId  = ch.id;
      d.streak     = 0;
      d.lastReset  = Date.now();
      d.usersToday = [];
      d.active     = true;
      gs[gid] = d;
      saveGS(gs);

      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0xff4500)
        .setTitle("🔥 Streak Grup Diaktifkan!")
        .setDescription(
          `Channel dipantau: ${ch}\n\n` +
          `**Aturan:**\n` +
          `> 🔥 Minimal **2 orang berbeda** harus kirim pesan di ${ch} setiap **24 jam**\n` +
          `> ⏰ Kalau tidak terpenuhi, streak **reset ke 0**\n` +
          `> 📈 Makin panjang streak, makin keren!\n\n` +
          `*Streak dimulai dari sekarang. Semangat!*`
        )
        .setFooter({ text: "Cek progress: /streakgrup status" })
      ] });
    }

    // ── STATUS ───────────────────────────────────────────────────────────────
    if (sub === "status") {
      if (!d.channelId)
        return interaction.reply({ content: "❌ Streak grup belum diset! Admin pakai `/streakgrup set #channel`", ephemeral: true });

      const ch       = interaction.guild.channels.cache.get(d.channelId);
      const streak   = d.streak || 0;
      const sisaMs   = 24 * 60 * 60 * 1000 - (Date.now() - (d.lastReset || 0));
      const sisaJam  = Math.max(0, Math.floor(sisaMs / 3600000));
      const sisaMnt  = Math.max(0, Math.floor((sisaMs % 3600000) / 60000));
      const sudah    = (d.usersToday || []).length;
      const kurang   = Math.max(0, 2 - sudah);

      // Tentukan tier api
      const api = streak === 0 ? "💀" : streak < 3 ? "🔥" : streak < 7 ? "🔥🔥" : streak < 14 ? "🔥🔥🔥" : streak < 30 ? "⚡🔥⚡" : "🌋🔥🌋";

      // Progress bar ke milestone berikutnya
      const milestones = [3, 7, 14, 30, 60, 100];
      const nextMile   = milestones.find(m => m > streak) || 100;
      const prevMile   = milestones.filter(m => m <= streak).pop() || 0;
      const pct        = Math.min(((streak - prevMile) / (nextMile - prevMile)) * 10, 10);
      const bar        = "🟥".repeat(Math.round(pct)) + "⬛".repeat(10 - Math.round(pct));

      // Milestone label
      const milestone = streak >= 100 ? "🏆 LEGENDA!" : streak >= 60 ? "💎 Diamond" : streak >= 30 ? "👑 Gold" : streak >= 14 ? "🥈 Silver" : streak >= 7 ? "🥉 Bronze" : streak >= 3 ? "📈 Pemula" : "🆕 Baru mulai";

      const embed = new EmbedBuilder()
        .setColor(streak === 0 ? 0x555555 : streak >= 30 ? 0xff6b00 : 0xff4500)
        .setTitle(`${api}  STREAK SERVER  ${api}`)
        .setDescription(
          `# 🔥 ${streak} Hari\n` +
          `${milestone}\n\n` +
          `**Progress ke ${nextMile} hari:**\n${bar} ${streak}/${nextMile}\n\n` +
          `📍 Channel: ${ch || "channel dihapus"}\n` +
          `👥 Sudah kirim hari ini: **${sudah}/2** orang${sudah >= 2 ? " ✅" : ` (butuh ${kurang} lagi!)`}\n` +
          `⏳ Sisa waktu: **${sisaJam} jam ${sisaMnt} menit**`
        )
        .addFields(
          { name: "🏅 Milestone", value:
            `🔥 3 hari\n🔥🔥 7 hari\n🔥🔥🔥 14 hari\n👑 30 hari\n💎 60 hari\n🌋 100 hari`,
            inline: true },
          { name: "👥 Kirim hari ini", value:
            (d.usersToday || []).slice(0, 10).map(uid => `<@${uid}>`).join("\n") || "Belum ada",
            inline: true },
        )
        .setFooter({ text: streak > 0 ? "Jangan sampai putus! 💪" : "Yuk mulai streak baru!" })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // ── RESET ────────────────────────────────────────────────────────────────
    if (sub === "reset") {
      d.streak     = 0;
      d.usersToday = [];
      d.lastReset  = Date.now();
      gs[gid] = d;
      saveGS(gs);
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0xed4245)
        .setTitle("💔 Streak Direset!")
        .setDescription("Streak server kembali ke 0. Mulai dari awal lagi!")
      ] });
    }
  },
};

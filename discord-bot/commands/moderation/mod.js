const {
  SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits,
} = require("discord.js");
const { successEmbed, errorEmbed, warnEmbed } = require("../../utils/embed");
const ms   = require("ms");
const fs   = require("fs");
const path = require("path");
const WDATA = path.join(__dirname, "../../data/warnings.json");

function loadW() { try { return JSON.parse(fs.readFileSync(WDATA, "utf8")); } catch { return {}; } }
function saveW(d) { fs.writeFileSync(WDATA, JSON.stringify(d, null, 2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("mod")
    .setDescription("🛡️ Perintah moderasi server")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)

    // ── ban ──────────────────────────────────────────────────────
    .addSubcommand(s => s.setName("ban").setDescription("🔨 Ban member dari server")
      .addUserOption(o => o.setName("user").setDescription("User yang akan di-ban").setRequired(true))
      .addStringOption(o => o.setName("alasan").setDescription("Alasan ban"))
      .addIntegerOption(o => o.setName("hapus_pesan").setDescription("Hapus pesan berapa hari (0-7)").setMinValue(0).setMaxValue(7)))

    // ── kick ─────────────────────────────────────────────────────
    .addSubcommand(s => s.setName("kick").setDescription("👢 Kick member dari server")
      .addUserOption(o => o.setName("user").setDescription("User yang akan di-kick").setRequired(true))
      .addStringOption(o => o.setName("alasan").setDescription("Alasan kick")))

    // ── mute ─────────────────────────────────────────────────────
    .addSubcommand(s => s.setName("mute").setDescription("🔇 Timeout (mute) member")
      .addUserOption(o => o.setName("user").setDescription("User yang akan di-mute").setRequired(true))
      .addStringOption(o => o.setName("durasi").setDescription("Durasi: 10m / 1h / 1d (max 28d)").setRequired(true))
      .addStringOption(o => o.setName("alasan").setDescription("Alasan mute")))

    // ── warn ─────────────────────────────────────────────────────
    .addSubcommand(s => s.setName("warn").setDescription("⚠️ Beri peringatan ke member")
      .addUserOption(o => o.setName("user").setDescription("User yang akan diberi warning").setRequired(true))
      .addStringOption(o => o.setName("alasan").setDescription("Alasan warning").setRequired(true)))

    // ── warnlist ─────────────────────────────────────────────────
    .addSubcommand(s => s.setName("warnlist").setDescription("📋 Lihat daftar peringatan member")
      .addUserOption(o => o.setName("member").setDescription("Filter per member (opsional)"))
      .addIntegerOption(o => o.setName("halaman").setDescription("Halaman (default 1)").setMinValue(1)))

    // ── clear ────────────────────────────────────────────────────
    .addSubcommand(s => s.setName("clear").setDescription("🗑️ Hapus sejumlah pesan di channel")
      .addIntegerOption(o => o.setName("jumlah").setDescription("Jumlah pesan yang dihapus (1-100)").setRequired(true).setMinValue(1).setMaxValue(100))
      .addUserOption(o => o.setName("user").setDescription("Hapus pesan dari user tertentu saja"))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    // ── BAN ───────────────────────────────────────────────────────
    if (sub === "ban") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.BanMembers))
        return interaction.reply({ embeds: [errorEmbed("Akses Ditolak", "Butuh permission Ban Members!")], ephemeral: true });
      const target = interaction.options.getMember("user");
      const reason = interaction.options.getString("alasan") || "Tidak ada alasan";
      const days   = interaction.options.getInteger("hapus_pesan") || 0;
      if (!target) return interaction.reply({ embeds: [errorEmbed("User Tidak Ditemukan", "User tidak ada di server!")], ephemeral: true });
      if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Kamu tidak bisa ban dirimu sendiri!")], ephemeral: true });
      if (!target.bannable) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Bot tidak bisa ban user ini! Cek hierarki role.")], ephemeral: true });
      try {
        await target.send({ embeds: [errorEmbed(`Kamu Di-ban dari ${interaction.guild.name}`, `**Alasan:** ${reason}`)] }).catch(() => {});
        await target.ban({ reason, deleteMessageDays: days });
        return interaction.reply({ embeds: [successEmbed("Member Di-ban!", `**${target.user.tag}** berhasil di-ban!\n**Alasan:** ${reason}`)] });
      } catch (e) { return interaction.reply({ embeds: [errorEmbed("Gagal Ban", e.message)], ephemeral: true }); }
    }

    // ── KICK ──────────────────────────────────────────────────────
    if (sub === "kick") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.KickMembers))
        return interaction.reply({ embeds: [errorEmbed("Akses Ditolak", "Butuh permission Kick Members!")], ephemeral: true });
      const target = interaction.options.getMember("user");
      const reason = interaction.options.getString("alasan") || "Tidak ada alasan";
      if (!target) return interaction.reply({ embeds: [errorEmbed("User Tidak Ditemukan", "User tidak ada di server!")], ephemeral: true });
      if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Kamu tidak bisa kick dirimu sendiri!")], ephemeral: true });
      if (!target.kickable) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Bot tidak bisa kick user ini!")], ephemeral: true });
      try {
        await target.send({ embeds: [errorEmbed(`Kamu Di-kick dari ${interaction.guild.name}`, `**Alasan:** ${reason}`)] }).catch(() => {});
        await target.kick(reason);
        return interaction.reply({ embeds: [successEmbed("Member Di-kick!", `**${target.user.tag}** berhasil di-kick!\n**Alasan:** ${reason}`)] });
      } catch (e) { return interaction.reply({ embeds: [errorEmbed("Gagal Kick", e.message)], ephemeral: true }); }
    }

    // ── MUTE ──────────────────────────────────────────────────────
    if (sub === "mute") {
      const target   = interaction.options.getMember("user");
      const durasiStr = interaction.options.getString("durasi");
      const reason   = interaction.options.getString("alasan") || "Tidak ada alasan";
      const duration = ms(durasiStr);
      if (!target) return interaction.reply({ embeds: [errorEmbed("User Tidak Ditemukan", "User tidak ada di server!")], ephemeral: true });
      if (!duration || duration > ms("28d")) return interaction.reply({ embeds: [errorEmbed("Durasi Tidak Valid", "Format: `10m`, `1h`, `1d`. Max 28 hari!")], ephemeral: true });
      if (!target.moderatable) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Bot tidak bisa mute user ini!")], ephemeral: true });
      try {
        await target.timeout(duration, reason);
        return interaction.reply({ embeds: [warnEmbed("Member Di-mute!", `**${target.user.tag}** di-mute selama **${durasiStr}**!\n**Alasan:** ${reason}`)] });
      } catch (e) { return interaction.reply({ embeds: [errorEmbed("Gagal Mute", e.message)], ephemeral: true }); }
    }

    // ── WARN ──────────────────────────────────────────────────────
    if (sub === "warn") {
      const target = interaction.options.getMember("user");
      const reason = interaction.options.getString("alasan");
      if (!target) return interaction.reply({ embeds: [errorEmbed("User Tidak Ditemukan", "User tidak ada di server!")], ephemeral: true });
      if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Kamu tidak bisa warn dirimu sendiri!")], ephemeral: true });
      const data  = loadW();
      const key   = `${interaction.guild.id}_${target.id}`;
      if (!data[key]) data[key] = [];
      data[key].push({ reason, by: interaction.user.tag, at: new Date().toISOString() });
      const total = data[key].length;
      saveW(data);
      await target.send({ embeds: [warnEmbed(`⚠️ Peringatan dari ${interaction.guild.name}`,
        `**Alasan:** ${reason}\n**Total Warning kamu:** ${total}\n\n> Harap patuhi peraturan server ya!`)] }).catch(() => {});
      let aksi = "";
      try {
        if (total >= 5) { await target.kick(`Auto-kick: ${total} warnings`); aksi = "\n🚫 **Auto-KICK** (5 warnings)!"; }
        else if (total >= 3) { await target.timeout(10 * 60 * 1000, `Auto-timeout: ${total} warnings`); aksi = "\n⏰ **Auto-TIMEOUT 10 menit** (3 warnings)!"; }
      } catch { aksi = "\n⚠️ Gagal eksekusi aksi otomatis (cek permission bot)"; }
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("⚠️ Warning Diberikan!")
        .setDescription(`**${target.user.tag}** mendapat peringatan!\n**Alasan:** ${reason}\n**Total Warning:** ${total}${aksi}`)
        .setFooter({ text: "Warn 3 = Timeout 10 menit | Warn 5 = Auto Kick" })] });
    }

    // ── WARNLIST ──────────────────────────────────────────────────
    if (sub === "warnlist") {
      const target  = interaction.options.getUser("member");
      const halaman = interaction.options.getInteger("halaman") || 1;
      const data    = loadW();
      let warns     = [];
      if (target) {
        const key = `${interaction.guildId}_${target.id}`;
        warns = (data[key] || []).map(w => ({ ...w, userName: target.username, userId: target.id }));
      } else {
        const guildWarns = Object.entries(data)
          .filter(([k]) => k.startsWith(interaction.guildId + "_"))
          .flatMap(([k, arr]) => arr.map(w => ({ ...w, userId: k.split("_")[1] })));
        warns = guildWarns;
      }
      if (!warns.length) return interaction.reply({ content: `📭 Tidak ada peringatan${target ? ` untuk ${target.username}` : ""}!`, ephemeral: true });
      const perHal = 5; const start = (halaman - 1) * perHal; const slice = warns.slice(start, start + perHal);
      const desc = slice.map((w, i) => {
        const tgl = new Date(w.at || Date.now()).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
        return `**${start + i + 1}.** <@${w.userId}>\n_${w.reason}_\nOleh: ${w.by || "Admin"} | ${tgl}`;
      }).join("\n\n");
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle(`📋 Daftar Peringatan — Halaman ${halaman}`)
        .setDescription(desc).setFooter({ text: `Total: ${warns.length} peringatan | Hal ${halaman}/${Math.ceil(warns.length / perHal)}` })], ephemeral: true });
    }

    // ── CLEAR ─────────────────────────────────────────────────────
    if (sub === "clear") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages))
        return interaction.reply({ embeds: [errorEmbed("Akses Ditolak", "Butuh permission Manage Messages!")], ephemeral: true });
      const amount     = interaction.options.getInteger("jumlah");
      const targetUser = interaction.options.getUser("user");
      await interaction.deferReply({ ephemeral: true });
      try {
        let messages = await interaction.channel.messages.fetch({ limit: 100 });
        if (targetUser) messages = messages.filter(m => m.author.id === targetUser.id).first(amount);
        else messages = messages.first(amount);
        const deleted = await interaction.channel.bulkDelete(messages, true);
        return interaction.editReply({ embeds: [successEmbed("Pesan Dihapus!", `✅ Berhasil menghapus **${deleted.size}** pesan${targetUser ? ` dari **${targetUser.tag}**` : ""}!`)] });
      } catch (e) { return interaction.editReply({ embeds: [errorEmbed("Gagal Hapus", `${e.message}\n(Pesan > 14 hari tidak bisa bulk delete)`)] }); }
    }
  },
};

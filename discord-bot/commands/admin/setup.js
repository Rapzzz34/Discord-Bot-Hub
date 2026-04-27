const {
  SlashCommandBuilder, EmbedBuilder, AttachmentBuilder,
  PermissionFlagsBits, ChannelType,
} = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");
const fs   = require("fs");
const path = require("path");
const EDATA = path.join(__dirname, "../../data/economy.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("setup")
    .setDescription("⚙️ [Admin] Konfigurasi & pengaturan server")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)

    // ── welcome ──────────────────────────────────────────────────
    .addSubcommand(s => s.setName("welcome").setDescription("👋 Set channel & pesan welcome member baru")
      .addChannelOption(o => o.setName("channel").setDescription("Channel welcome").setRequired(true).addChannelTypes(ChannelType.GuildText))
      .addStringOption(o => o.setName("pesan").setDescription("Pesan custom — {user} = mention, {server} = nama server")))

    // ── testwelcome ──────────────────────────────────────────────
    .addSubcommand(s => s.setName("testwelcome").setDescription("🧪 Preview pesan welcome"))

    // ── confess ──────────────────────────────────────────────────
    .addSubcommand(s => s.setName("confess").setDescription("💌 Set channel confess anonim")
      .addChannelOption(o => o.setName("channel").setDescription("Channel confess").setRequired(true).addChannelTypes(ChannelType.GuildText)))

    // ── game ─────────────────────────────────────────────────────
    .addSubcommand(s => s.setName("game").setDescription("🎮 Set channel khusus untuk game")
      .addChannelOption(o => o.setName("channel").setDescription("Channel game").setRequired(true).addChannelTypes(ChannelType.GuildText)))

    // ── slowmode ─────────────────────────────────────────────────
    .addSubcommand(s => s.setName("slowmode").setDescription("⏱️ Set slowmode channel")
      .addIntegerOption(o => o.setName("detik").setDescription("Detik (0 = matikan)").setRequired(true).setMinValue(0).setMaxValue(21600))
      .addChannelOption(o => o.setName("channel").setDescription("Channel target (default: channel ini)").addChannelTypes(ChannelType.GuildText)))

    // ── lockchannel ──────────────────────────────────────────────
    .addSubcommand(s => s.setName("lockchannel").setDescription("🔒 Lock / unlock channel")
      .addStringOption(o => o.setName("aksi").setDescription("Lock atau unlock?").setRequired(true)
        .addChoices({ name: "🔒 Lock", value: "lock" }, { name: "🔓 Unlock", value: "unlock" }))
      .addStringOption(o => o.setName("alasan").setDescription("Alasan (opsional)")))

    // ── antiinvite ───────────────────────────────────────────────
    .addSubcommand(s => s.setName("antiinvite").setDescription("🔗 Aktifkan/nonaktifkan filter link invite")
      .addStringOption(o => o.setName("status").setDescription("On atau Off?").setRequired(true)
        .addChoices({ name: "✅ Aktifkan", value: "on" }, { name: "❌ Nonaktifkan", value: "off" })))

    // ── logchannel ───────────────────────────────────────────────
    .addSubcommand(s => s.setName("logchannel").setDescription("📋 Set channel log aktivitas server")
      .addChannelOption(o => o.setName("channel").setDescription("Channel log (kosong = nonaktifkan)").addChannelTypes(ChannelType.GuildText))
      .addBooleanOption(o => o.setName("pesan_edit").setDescription("Log edit pesan? (default: true)"))
      .addBooleanOption(o => o.setName("pesan_hapus").setDescription("Log hapus pesan? (default: true)")))

    // ── rules ────────────────────────────────────────────────────
    .addSubcommand(s => s.setName("rules").setDescription("📋 Kirim peraturan server ke channel ini"))

    // ── airdrop ──────────────────────────────────────────────────
    .addSubcommand(s => s.setName("airdrop").setDescription("🎁 Drop koin ke semua member aktif sekaligus")
      .addIntegerOption(o => o.setName("jumlah").setDescription("Koin per orang").setRequired(true).setMinValue(1).setMaxValue(10000))
      .addStringOption(o => o.setName("alasan").setDescription("Alasan airdrop")))

    // ── backup ───────────────────────────────────────────────────
    .addSubcommand(s => s.setName("backup").setDescription("💾 Export semua pengaturan bot ke file JSON"))

    // ── boosttracker ─────────────────────────────────────────────
    .addSubcommand(s => s.setName("boosttracker").setDescription("🚀 Set notifikasi & bonus koin saat ada yang boost server")
      .addChannelOption(o => o.setName("channel").setDescription("Channel notif boost (kosong = nonaktifkan)").addChannelTypes(ChannelType.GuildText))
      .addIntegerOption(o => o.setName("bonus_koin").setDescription("Bonus koin untuk booster (default: 500, 0 = tanpa bonus)").setMinValue(0).setMaxValue(10000)))

    // ── logvoice ─────────────────────────────────────────────────
    .addSubcommand(s => s.setName("logvoice").setDescription("🔊 Set channel log aktivitas voice (join/leave/pindah)")
      .addChannelOption(o => o.setName("channel").setDescription("Channel log voice (kosong = nonaktifkan)").addChannelTypes(ChannelType.GuildText)))

    // ── welcomedm ────────────────────────────────────────────────
    .addSubcommand(s => s.setName("welcomedm").setDescription("📩 Atur DM otomatis ke member baru saat join")
      .addStringOption(o => o.setName("status").setDescription("Aktifkan atau matikan?").setRequired(true)
        .addChoices({ name: "✅ Aktifkan", value: "on" }, { name: "❌ Matikan", value: "off" }))
      .addStringOption(o => o.setName("pesan").setDescription("Pesan DM custom (kosong = pakai default)")))

    // ── autohapus ────────────────────────────────────────────────
    .addSubcommand(s => s.setName("autohapus").setDescription("🗑️ Set pesan di channel otomatis terhapus setelah waktu tertentu")
      .addChannelOption(o => o.setName("channel").setDescription("Channel yang mau diset").setRequired(true).addChannelTypes(ChannelType.GuildText))
      .addStringOption(o => o.setName("durasi").setDescription("Berapa lama sebelum dihapus?").setRequired(true)
        .addChoices(
          { name: "5 detik",   value: "5000"    },
          { name: "10 detik",  value: "10000"   },
          { name: "30 detik",  value: "30000"   },
          { name: "1 menit",   value: "60000"   },
          { name: "5 menit",   value: "300000"  },
          { name: "10 menit",  value: "600000"  },
          { name: "30 menit",  value: "1800000" },
          { name: "1 jam",     value: "3600000" },
          { name: "❌ Matikan", value: "off"     },
        ))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const cfg = loadConfig(interaction.guild.id);

    // ── WELCOME ───────────────────────────────────────────────────
    if (sub === "welcome") {
      const channel  = interaction.options.getChannel("channel");
      const customMsg = interaction.options.getString("pesan");
      saveConfig(interaction.guildId, { welcomeChannelId: channel.id, welcomeMessage: customMsg || null });
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("✅ Welcome Channel Diatur!")
        .addFields({ name: "📢 Channel", value: `${channel}`, inline: true }, { name: "💬 Pesan", value: customMsg || "Default (embed otomatis)", inline: true })
        .addFields({ name: "💡 Tips", value: "Gunakan `/setup testwelcome` untuk preview!" })], ephemeral: true });
    }

    // ── TESTWELCOME ───────────────────────────────────────────────
    if (sub === "testwelcome") {
      const member  = interaction.member;
      const targetCh = cfg.welcomeChannelId
        ? interaction.guild.channels.cache.get(cfg.welcomeChannelId)
        : interaction.channel;
      if (!targetCh) return interaction.reply({ content: "❌ Channel welcome belum diatur! Pakai `/setup welcome` dulu.", ephemeral: true });
      const desc = cfg.welcomeMessage
        ? cfg.welcomeMessage.replace("{user}", `${member}`).replace("{server}", interaction.guild.name)
        : `Halo ${member}! 👋\n\nSelamat datang di **${interaction.guild.name}**!\n\n📋 Baca peraturan, pilih role, dan mulai ngobrol!\n\n🎉 Kamu adalah member ke-**${interaction.guild.memberCount}**!`;
      await targetCh.send({ embeds: [new EmbedBuilder().setColor(0x5865f2).setTitle("✨ Member Baru Bergabung! ✨")
        .setDescription(desc).setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
        .addFields({ name: "👤 Username", value: member.user.tag, inline: true }, { name: "📅 Bergabung", value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true }, { name: "👥 Total Member", value: `${interaction.guild.memberCount}`, inline: true })
        .setFooter({ text: `${interaction.guild.name} • Semoga betah! 💜` }).setTimestamp()] });
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("🧪 Preview Dikirim!").setDescription(`Preview welcome dikirim ke ${targetCh}!`)], ephemeral: true });
    }

    // ── CONFESS ───────────────────────────────────────────────────
    if (sub === "confess") {
      const ch = interaction.options.getChannel("channel");
      saveConfig(interaction.guild.id, { confessChannelId: ch.id });
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x57f287)
        .setDescription(`✅ Channel confess diset ke ${ch}!\nUser bisa kirim confess anonim dengan \`/confess\``)], ephemeral: true });
    }

    // ── GAME ──────────────────────────────────────────────────────
    if (sub === "game") {
      const channel = interaction.options.getChannel("channel");
      saveConfig(interaction.guildId, { gameChannelId: channel.id });
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("🎮 Channel Game Diatur!")
        .setDescription(`Semua perintah game sekarang hanya bisa digunakan di ${channel}!`)], ephemeral: true });
    }

    // ── SLOWMODE ──────────────────────────────────────────────────
    if (sub === "slowmode") {
      const detik = interaction.options.getInteger("detik");
      const ch    = interaction.options.getChannel("channel") || interaction.channel;
      try {
        await ch.setRateLimitPerUser(detik, `Diset oleh ${interaction.user.username}`);
        const status = detik === 0 ? "dimatikan 🟢" : `${detik} detik 🔴`;
        return interaction.reply({ embeds: [new EmbedBuilder().setColor(detik ? 0xed4245 : 0x57f287).setTitle("⏱️ Slowmode Diupdate")
          .setDescription(`Channel: <#${ch.id}>\nSlowmode: **${status}**`)] });
      } catch { return interaction.reply({ content: "❌ Tidak punya permission!", ephemeral: true }); }
    }

    // ── LOCKCHANNEL ───────────────────────────────────────────────
    if (sub === "lockchannel") {
      const aksi   = interaction.options.getString("aksi");
      const alasan = interaction.options.getString("alasan") || "Tidak ada alasan";
      const ch     = interaction.channel;
      const everyone = interaction.guild.roles.everyone;
      try {
        if (aksi === "lock") {
          await ch.permissionOverwrites.edit(everyone, { SendMessages: false });
          return interaction.reply({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("🔒 Channel Dikunci!")
            .setDescription(`Channel <#${ch.id}> dikunci!\n**Alasan:** ${alasan}`)] });
        } else {
          await ch.permissionOverwrites.edit(everyone, { SendMessages: null });
          return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("🔓 Channel Dibuka!")
            .setDescription(`Channel <#${ch.id}> dibuka kembali!\n**Alasan:** ${alasan}`)] });
        }
      } catch { return interaction.reply({ content: "❌ Tidak punya permission!", ephemeral: true }); }
    }

    // ── ANTIINVITE ────────────────────────────────────────────────
    if (sub === "antiinvite") {
      const status = interaction.options.getString("status");
      cfg.antiInvite = (status === "on");
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(status === "on" ? 0x57f287 : 0xed4245)
        .setDescription(status === "on"
          ? "🔗✅ Anti-invite **diaktifkan!** Setiap link invite Discord lain akan otomatis dihapus!"
          : "🔗❌ Anti-invite **dinonaktifkan.**")], ephemeral: true });
    }

    // ── LOGCHANNEL ────────────────────────────────────────────────
    if (sub === "logchannel") {
      const ch = interaction.options.getChannel("channel");
      if (!ch) {
        cfg.logChannelId = null;
        saveConfig(interaction.guild.id, cfg);
        return interaction.reply({ content: "✅ Log channel dinonaktifkan.", ephemeral: true });
      }
      cfg.logChannelId  = ch.id;
      cfg.logMsgEdit    = interaction.options.getBoolean("pesan_edit") ?? true;
      cfg.logMsgDelete  = interaction.options.getBoolean("pesan_hapus") ?? true;
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("📋 Log Channel Diset!")
        .setDescription(`Channel: ${ch}\n✅ Log join/leave/ban: aktif\n${cfg.logMsgEdit ? "✅" : "❌"} Log edit pesan\n${cfg.logMsgDelete ? "✅" : "❌"} Log hapus pesan`)], ephemeral: true });
    }

    // ── RULES ─────────────────────────────────────────────────────
    if (sub === "rules") {
      await interaction.reply({ content: "✅ Mengirim rules...", ephemeral: true });
      await interaction.channel.send({ embeds: [new EmbedBuilder().setColor(0x5865f2).setTitle("📋 Peraturan Server — With Friends")
        .setDescription("Baca dan ikuti semua aturan di bawah ya! Demi kenyamanan kita semua 🙏")
        .addFields(
          { name: "1️⃣ Saling Menghormati", value: "Hormati semua member. Tidak ada tempat untuk bully, menghina, atau merendahkan orang lain." },
          { name: "2️⃣ Dilarang Spam", value: "Jangan kirim pesan berulang, emoji berlebihan, atau mention orang tanpa alasan jelas." },
          { name: "3️⃣ Dilarang Konten NSFW", value: "Dilarang keras mengirim gambar/video/teks yang bersifat vulgar. Server ini untuk semua umur." },
          { name: "4️⃣ Dilarang Promosi & Iklan", value: "Jangan promosiin server lain, produk, atau link mencurigakan tanpa izin admin." },
          { name: "5️⃣ Pakai Channel yang Benar", value: "Gunakan channel sesuai fungsinya. Game di channel game, obrolan di general, dst." },
          { name: "6️⃣ Jaga Bahasa", value: "Boleh santai, tapi jaga kata-kata. Kata kasar berlebihan atau menyinggung SARA tidak diperbolehkan." },
          { name: "7️⃣ Dengarkan Admin & Mod", value: "Keputusan admin/moderator bersifat final. Masalah? Bicarakan baik-baik via DM." },
          { name: "8️⃣ Ikuti Discord ToS", value: "Semua member wajib ikuti aturan resmi Discord. Cek di: discord.com/terms" },
        ).setFooter({ text: "Dengan berada di server ini, kamu dianggap sudah membaca & menyetujui semua aturan. ✅" }).setTimestamp()] });
    }

    // ── AIRDROP ───────────────────────────────────────────────────
    if (sub === "airdrop") {
      await interaction.deferReply();
      const jumlah = interaction.options.getInteger("jumlah");
      const alasan = interaction.options.getString("alasan") || "Hadiah dari Admin!";
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA, "utf8")); } catch {}
      const aktif = Object.keys(econ).filter(uid => !uid.includes("anni_") && econ[uid] && (econ[uid].xp || 0) > 0);
      if (!aktif.length) return interaction.editReply("❌ Belum ada member aktif!");
      aktif.forEach(uid => { if (!econ[uid]) econ[uid] = { coins: 0 }; econ[uid].coins = (econ[uid].coins || 0) + jumlah; });
      fs.writeFileSync(EDATA, JSON.stringify(econ, null, 2));
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(0xf1c40f).setTitle("🎁 AIRDROP BERHASIL!")
        .setDescription(`**${jumlah} koin** dibagikan ke **${aktif.length} member** aktif!\n\nTotal: **${(jumlah * aktif.length).toLocaleString()} koin**\n\n💬 Alasan: _${alasan}_`)
        .setFooter({ text: `Dieksekusi oleh ${interaction.user.username}` })] });
    }

    // ── BACKUP ────────────────────────────────────────────────────
    if (sub === "backup") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator))
        return interaction.reply({ content: "❌ Butuh permission Administrator!", ephemeral: true });
      const backup = {
        server: { id: interaction.guild.id, name: interaction.guild.name, tanggal: new Date().toISOString() },
        config: cfg,
        _info: "Backup config Rapp Bot",
      };
      const buf    = Buffer.from(JSON.stringify(backup, null, 2), "utf8");
      const attach = new AttachmentBuilder(buf, { name: `rapp_backup_${interaction.guild.id}_${Date.now()}.json` });
      return interaction.reply({ content: "✅ Backup config berhasil!", files: [attach], ephemeral: true });
    }

    // ── BOOSTTRACKER ──────────────────────────────────────────────
    if (sub === "boosttracker") {
      const ch        = interaction.options.getChannel("channel");
      const bonusKoin = interaction.options.getInteger("bonus_koin");

      if (!ch) {
        delete cfg.boostChannelId;
        saveConfig(interaction.guild.id, cfg);
        return interaction.reply({ content: "✅ Boost tracker dinonaktifkan.", flags: 64 });
      }

      cfg.boostChannelId  = ch.id;
      if (bonusKoin !== null) cfg.boostBonusKoin = bonusKoin;
      else if (cfg.boostBonusKoin === undefined) cfg.boostBonusKoin = 500;
      saveConfig(interaction.guild.id, cfg);

      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0xf47fff)
        .setTitle("🚀 Boost Tracker Aktif!")
        .setDescription(
          `Notifikasi boost akan dikirim ke ${ch}.\n\n` +
          `🎁 **Bonus koin booster:** ${cfg.boostBonusKoin} koin\n\n` +
          `Bot akan otomatis:\n` +
          `> 💜 Umumkan siapa yang boost\n` +
          `> 💰 Kasih bonus koin ke booster\n` +
          `> 💔 Notif kalau ada yang berhenti boost`
        )
      ], flags: 64 });
    }

    // ── LOGVOICE ──────────────────────────────────────────────────
    if (sub === "logvoice") {
      const ch = interaction.options.getChannel("channel");
      if (!ch) {
        delete cfg.voiceLogChannelId;
        saveConfig(interaction.guild.id, cfg);
        return interaction.reply({ content: "✅ Log voice dinonaktifkan.", flags: 64 });
      }
      cfg.voiceLogChannelId = ch.id;
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle("🔊 Log Voice Diaktifkan!")
        .setDescription(`Aktivitas voice (join/leave/pindah) akan dicatat di ${ch}.\n\n**Yang dicatat:**\n🟢 Member join voice\n🔴 Member leave voice\n🟡 Member pindah channel`)
      ], flags: 64 });
    }

    // ── WELCOMEDM ─────────────────────────────────────────────────
    if (sub === "welcomedm") {
      const status = interaction.options.getString("status");
      const pesan  = interaction.options.getString("pesan");
      cfg.welcomeDM = (status === "on");
      if (pesan) cfg.welcomeDMMessage = pesan;
      else if (status === "off") delete cfg.welcomeDMMessage;
      saveConfig(interaction.guild.id, cfg);

      if (status === "on") {
        return interaction.reply({ embeds: [new EmbedBuilder()
          .setColor(0x57f287)
          .setTitle("📩 Welcome DM Diaktifkan!")
          .setDescription(
            `Setiap member baru akan dapat DM otomatis dari bot saat join.\n\n` +
            (pesan ? `**Pesan custom:**\n${pesan}` : `*Menggunakan pesan default (panduan server + info command)*`)
          )
        ], flags: 64 });
      } else {
        return interaction.reply({ content: "❌ Welcome DM dinonaktifkan. Member baru tidak akan di-DM.", flags: 64 });
      }
    }

    // ── AUTOHAPUS ─────────────────────────────────────────────────
    if (sub === "autohapus") {
      const ch      = interaction.options.getChannel("channel");
      const durasi  = interaction.options.getString("durasi");
      if (!cfg.autoHapus) cfg.autoHapus = {};

      if (durasi === "off") {
        delete cfg.autoHapus[ch.id];
        saveConfig(interaction.guild.id, cfg);
        return interaction.reply({ embeds: [new EmbedBuilder()
          .setColor(0xed4245)
          .setTitle("🗑️ Auto Hapus Dimatikan")
          .setDescription(`Pesan di ${ch} tidak akan auto-terhapus lagi.`)
        ], ephemeral: true });
      }

      cfg.autoHapus[ch.id] = parseInt(durasi);
      saveConfig(interaction.guild.id, cfg);

      const label = { "5000":"5 detik","10000":"10 detik","30000":"30 detik","60000":"1 menit","300000":"5 menit","600000":"10 menit","1800000":"30 menit","3600000":"1 jam" }[durasi] || durasi;
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle("🗑️ Auto Hapus Diaktifkan!")
        .setDescription(`Semua pesan di ${ch} akan otomatis terhapus setelah **${label}**.\n\n⚠️ Pesan bot tidak ikut terhapus.`)
        .setFooter({ text: "Matikan dengan pilih ❌ Matikan" })
      ], ephemeral: true });
    }
  },
};

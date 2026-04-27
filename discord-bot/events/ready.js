const { ActivityType, EmbedBuilder } = require("discord.js");

module.exports = {
  name: "ready",
  once: true,
  async execute(client) {
    console.log(`\n✅ Bot berhasil login sebagai: ${client.user.tag}`);
    console.log(`📊 Melayani ${client.guilds.cache.size} server`);
    console.log(`👥 Total ${client.users.cache.size} user\n`);

    // Set status bot berputar
    const statuses = [
      { name: "🎵 Musik bareng kalian!", type: ActivityType.Listening },
      { name: "🛡️ Menjaga server...", type: ActivityType.Watching },
      { name: "/help untuk bantuan", type: ActivityType.Playing },
      { name: "👥 Komunitas Discord", type: ActivityType.Watching },
    ];

    let i = 0;
    setInterval(() => {
      const status = statuses[i % statuses.length];
      client.user.setPresence({
        activities: [{ name: status.name, type: status.type }],
        status: "online",
      });
      i++;
    }, 10000);

    // Auto-post rules ke channel #rules (sekali saja)
    const { saveConfig, loadConfig: loadCfg } = require("../utils/config");
    const { EmbedBuilder } = require("discord.js");
    for (const guild of client.guilds.cache.values()) {
      const cfg = loadCfg(guild.id);
      if (cfg.rulesSent) continue;

      const rulesChannel =
        guild.channels.cache.find(c => c.name === "rules") ||
        guild.channels.cache.find(c => c.name.includes("rule") || c.name.includes("peraturan") || c.name.includes("aturan"));

      if (!rulesChannel) continue;

      try {
        await rulesChannel.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0x5865f2)
              .setTitle("📋 Peraturan Server — With Friends")
              .setDescription("Baca dan ikuti semua aturan di bawah ya! Demi kenyamanan kita semua 🙏")
              .addFields(
                { name: "1️⃣ Saling Menghormati",      value: "Hormati semua member tanpa terkecuali. Tidak ada tempat untuk bully, menghina, atau merendahkan orang lain — dalam bentuk apapun." },
                { name: "2️⃣ Dilarang Spam",            value: "Jangan kirim pesan berulang, emoji berlebihan, atau mention orang tanpa alasan jelas." },
                { name: "3️⃣ Dilarang Konten NSFW",     value: "Dilarang keras mengirim gambar, video, atau teks yang bersifat vulgar/dewasa. Server ini untuk semua umur." },
                { name: "4️⃣ Dilarang Promosi & Iklan", value: "Jangan promosiin server lain, produk, atau link mencurigakan tanpa izin admin. Bisa langsung di-kick." },
                { name: "5️⃣ Pakai Channel yang Benar", value: "Gunakan channel sesuai fungsinya. Game di channel game, obrolan umum di general, dan seterusnya." },
                { name: "6️⃣ Jaga Bahasa",              value: "Boleh santai dan bercanda, tapi tetap jaga kata-kata. Kata kasar berlebihan atau yang menyinggung SARA tidak diperbolehkan." },
                { name: "7️⃣ Dengarkan Admin & Mod",    value: "Keputusan admin dan moderator bersifat final. Kalau ada masalah, bicarakan baik-baik lewat DM." },
                { name: "8️⃣ Ikuti Discord Terms of Service", value: "Semua member wajib mengikuti aturan resmi Discord. Cek di: discord.com/terms" },
              )
              .setFooter({ text: "Dengan berada di server ini, kamu dianggap sudah membaca & menyetujui semua aturan. ✅" })
              .setTimestamp(),
          ],
        });
        saveConfig(guild.id, { ...cfg, rulesSent: true });
        console.log(`📋 Rules dikirim ke #${rulesChannel.name} di ${guild.name}`);
      } catch (e) {
        console.log(`⚠️ Gagal kirim rules: ${e.message}`);
      }
    }

    // Cek ulang tahun — setiap jam
    const birthdayCheck = async () => {
      const { EmbedBuilder } = require("discord.js");
      const fs   = require("fs");
      const path = require("path");
      const bdPath = path.join(__dirname, "../data/birthdays.json");
      let bdData = {};
      try { bdData = JSON.parse(fs.readFileSync(bdPath, "utf8")); } catch {}

      const now   = new Date();
      const bulan = now.getMonth() + 1;
      const hari  = now.getDate();

      for (const [gid, gdata] of Object.entries(bdData)) {
        if (!gdata.channel || !gdata.users) continue;
        const guild = client.guilds.cache.get(gid);
        if (!guild) continue;
        const ch = guild.channels.cache.get(gdata.channel);
        if (!ch) continue;

        for (const [uid, u] of Object.entries(gdata.users)) {
          if (u.bulan === bulan && u.hari === hari) {
            const lastWish = u.lastWish || 0;
            const sudahDiucapkan = new Date(lastWish).toDateString() === now.toDateString();
            if (sudahDiucapkan) continue;
            bdData[gid].users[uid].lastWish = Date.now();
            try {
              const member = await guild.members.fetch(uid).catch(() => null);
              if (member) {
                await ch.send({
                  content: `🎂 **SELAMAT ULANG TAHUN** <@${uid}>!! 🎉🎊`,
                  embeds: [new EmbedBuilder()
                    .setColor(0xff6b9d)
                    .setTitle(`🎂 Happy Birthday, ${u.username}! 🎂`)
                    .setDescription(`Semoga panjang umur, sehat selalu, dan semua keinginan terkabul ya! 🥳\n\nDari seluruh keluarga besar **${guild.name}** ❤️`)
                    .setThumbnail(member.user.displayAvatarURL())
                    .setTimestamp()],
                });
              }
            } catch {}
          }
        }
      }
      fs.writeFileSync(bdPath, JSON.stringify(bdData, null, 2));
    };
    setInterval(birthdayCheck, 60 * 60 * 1000); // cek setiap jam
    birthdayCheck(); // cek langsung saat startup

    // Stats channel — auto-buat + update tiap 10 menit
    const { loadConfig, saveConfig: saveCfg } = require("../utils/config");
    try {
      const { updateStats } = require("../commands/admin/statschannel");

      // Auto-buat stats channel khusus kategori sendiri kalau belum ada
      for (const guild of client.guilds.cache.values()) {
        const cfg = loadConfig(guild.id);
        if (!cfg.statsChannel) {
          try {
            // Cari atau buat kategori khusus "📊 STATISTIK"
            let kategoriStats =
              guild.channels.cache.find(c => c.type === 4 && c.name.toLowerCase().includes("statistik"));

            if (!kategoriStats) {
              kategoriStats = await guild.channels.create({
                name: "📊 STATISTIK",
                type: 4, // GuildCategory
                position: 0,
              });
              console.log(`📁 Auto-buat kategori STATISTIK di ${guild.name}`);
            }

            // Selalu pastikan kategori di posisi paling atas
            await kategoriStats.setPosition(0).catch(() => {});

            // Hapus channel member-stats yang ada di luar kategori STATISTIK
            const dupChannels = guild.channels.cache.filter(
              c => c.name.includes("member-stats") && c.parentId !== kategoriStats.id
            );
            for (const ch of dupChannels.values()) {
              await ch.delete("Cleanup: dipindah ke kategori STATISTIK").catch(() => {});
              console.log(`🗑️ Hapus channel duplikat: ${ch.name}`);
            }

            // Cari atau buat channel member-stats di dalam kategori itu
            let statsCh = guild.channels.cache.find(
              c => c.parentId === kategoriStats.id && c.name.includes("member-stats")
            );

            if (!statsCh) {
              statsCh = await guild.channels.create({
                name: "📊・member-stats",
                type: 0, // GuildText
                parent: kategoriStats.id,
                topic: "Statistik member server — update otomatis",
                permissionOverwrites: [
                  { id: guild.id, allow: ["ViewChannel"], deny: ["SendMessages"] },
                ],
              });
              console.log(`📊 Auto-buat stats channel di ${guild.name}`);
            }

            cfg.statsChannel   = statsCh.id;
            cfg.statsMessageId = null;
            saveCfg(guild.id, cfg);
            await updateStats(guild, cfg);
          } catch (e) {
            console.log(`⚠️ Gagal auto-buat stats channel di ${guild.name}: ${e.message}`);
          }
        }
      }

      // Update tiap 10 menit
      setInterval(async () => {
        for (const guild of client.guilds.cache.values()) {
          const cfg = loadConfig(guild.id);
          if (cfg.statsChannel) await updateStats(guild, cfg).catch(() => {});
        }
      }, 10 * 60 * 1000);
    } catch(e) { console.error("statschannel error:", e.message); }

    // ── Motivasi Harian — cek setiap menit, kirim di jam yang dikonfigurasi ──
    const { kirimMotivasi } = require("../commands/admin/motivasi");
    const OpenAI = require("openai");
    const motivasiAI = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });
    let lastMotivasiDay = {};
    setInterval(async () => {
      const now = new Date();
      for (const guild of client.guilds.cache.values()) {
        const cfg = loadConfig(guild.id);
        if (!cfg.motivasiChannelId) continue;
        const jam   = cfg.motivasiJam ?? 7;
        const today = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
        if (now.getHours() === jam && lastMotivasiDay[guild.id] !== today) {
          lastMotivasiDay[guild.id] = today;
          const ch = guild.channels.cache.get(cfg.motivasiChannelId);
          if (ch) await kirimMotivasi(guild, ch, motivasiAI).catch(() => {});
        }
      }
    }, 60 * 1000);

    // ── Lotre Mingguan — undian setiap Minggu jam 00:00 ─────────────────────
    const fs   = require("fs");
    const path = require("path");
    const EDATA = path.join(__dirname, "../data/economy.json");
    const lotre = require("../commands/games/lotre");
    const checkLotreUndian = async () => {
      const now = new Date();
      if (now.getDay() === 0 && now.getHours() === 0 && now.getMinutes() < 2) {
        for (const guild of client.guilds.cache.values()) {
          await lotre.doUndian(guild, client).catch(() => {});
        }
      }
    };
    setInterval(checkLotreUndian, 60_000);

    // ── Pengingat Minum Air ───────────────────────────────────────────────────
    const waterPath = path.join(__dirname, "../data/water.json");
    const lastWater = {};
    setInterval(async () => {
      let wData = {};
      try { wData = JSON.parse(fs.readFileSync(waterPath,"utf8")); } catch {}
      for (const [gid, w] of Object.entries(wData)) {
        if (!w?.aktif || !w?.channelId) continue;
        const intervalMs = (w.intervalJam||2) * 3600_000;
        const last = lastWater[gid] || 0;
        if (Date.now() - last >= intervalMs) {
          lastWater[gid] = Date.now();
          const guild = client.guilds.cache.get(gid);
          if (!guild) continue;
          const ch = guild.channels.cache.get(w.channelId);
          if (ch) await ch.send({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("💧 Pengingat Minum Air!")
            .setDescription(`Hei! Sudah waktunya minum air putih! 💧\n\nJaga kesehatan ya~ Minum minimal 8 gelas sehari! 🥤\n\n_Pengingat tiap ${w.intervalJam||2} jam_`)] }).catch(()=>{});
        }
      }
    }, 60_000);

    // ── Drop Hadiah — siapa cepat klik tombol, dia dapat (anti-inflasi) ───────
    // Interval acak 8–16 jam, jumlah 30–100 koin, klaim tombol 60 detik
    const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
    const scheduleNextDrop = () => {
      const jamAcak = (Math.random() * 8 + 8) * 3600_000; // 8–16 jam
      setTimeout(async () => {
        try {
          const bonus = Math.floor(Math.random() * 71) + 30; // 30–100 koin
          for (const guild of client.guilds.cache.values()) {
            const cfg = loadConfig(guild.id);
            const ch  = cfg.hadiahChannelId ? guild.channels.cache.get(cfg.hadiahChannelId) :
              guild.channels.cache.find(c => c.name.includes("drop-hadiah")) ||
              guild.channels.cache.find(c => c.name.includes("giveaway")) ||
              guild.channels.cache.find(c => c.name.includes("bot-commands"));
            if (!ch) continue;

            const row = new ActionRowBuilder().addComponents(
              new ButtonBuilder().setCustomId("drop_klaim").setLabel("🎁 Klaim!").setStyle(ButtonStyle.Success)
            );
            const embed = new EmbedBuilder()
              .setColor(0xf1c40f)
              .setTitle("🎁 Drop Hadiah Muncul!")
              .setDescription(`Klik tombol **🎁 Klaim!** duluan sebelum kadaluarsa!\n\n💰 Hadiah: **${bonus} koin**\n⏱️ Kadaluarsa dalam **60 detik**`)
              .setFooter({ text: "Siapa cepat dia yang dapat!" })
              .setTimestamp();

            let msg;
            try { msg = await ch.send({ embeds: [embed], components: [row] }); } catch { continue; }

            const collector = msg.createMessageComponentCollector({ time: 60_000 });
            let claimed = false;

            collector.on("collect", async btn => {
              if (claimed) return btn.reply({ content: "⚠️ Sudah diklaim orang lain!", ephemeral: true });
              claimed = true;
              collector.stop();

              // Catat ke ekonomi
              let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA, "utf8")); } catch {}
              if (!econ[btn.user.id]) econ[btn.user.id] = { coins: 0, xp: 0 };
              econ[btn.user.id].coins = (econ[btn.user.id].coins || 0) + bonus;
              fs.writeFileSync(EDATA, JSON.stringify(econ, null, 2));

              await btn.update({
                embeds: [new EmbedBuilder()
                  .setColor(0x2ecc71)
                  .setTitle("🎉 Hadiah Diklaim!")
                  .setDescription(`<@${btn.user.id}> berhasil klaim **+${bonus} koin**! 🏆\n\nDrop berikutnya muncul dalam 8–16 jam. Stay tune!`)
                  .setTimestamp()],
                components: [],
              });
            });

            collector.on("end", async (_, reason) => {
              if (!claimed && reason === "time") {
                await msg.edit({
                  embeds: [new EmbedBuilder()
                    .setColor(0xed4245)
                    .setTitle("⏰ Drop Kadaluarsa!")
                    .setDescription(`Tidak ada yang klaim **${bonus} koin** tepat waktu. Sayang banget!\n\nDrop berikutnya datang dalam 8–16 jam lagi.`)
                    .setTimestamp()],
                  components: [],
                }).catch(() => {});
              }
            });
          }
        } catch (e) { console.error("Drop hadiah error:", e.message); }
        scheduleNextDrop(); // jadwalkan drop berikutnya
      }, jamAcak);
    };
    scheduleNextDrop(); // mulai jadwal pertama

    // ── Pajak Koin — potong 1-2% koin idle setiap 7 hari ────────────────────
    const PAJAK_INTERVAL = 7 * 24 * 60 * 60 * 1000;
    setInterval(async () => {
      try {
        let econ = JSON.parse(fs.readFileSync(EDATA,"utf8"));
        let pajakTotal = 0;
        for (const uid of Object.keys(econ)) {
          const koin = econ[uid].coins || 0;
          if (koin > 500) {
            const pct  = (Math.random() * 0.01) + 0.01; // 1-2%
            const potong = Math.floor(koin * pct);
            econ[uid].coins -= potong;
            pajakTotal += potong;
          }
        }
        fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
        console.log(`💸 Pajak mingguan: ${pajakTotal} koin dipotong dari semua member`);
        // Umumkan di server
        for (const guild of client.guilds.cache.values()) {
          const cfg = loadConfig(guild.id);
          const ch  = cfg.motivasiChannelId ? guild.channels.cache.get(cfg.motivasiChannelId) : null;
          if (ch) await ch.send({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("💸 Pajak Mingguan!")
            .setDescription(`Pemerintah server memungut pajak **1-2%** dari koin yang diam-diam di dompet!\n\nTotal pajak: **${pajakTotal.toLocaleString()} koin**\n\nAktif terus dan habisin koinmu sebelum kena pajak lagi minggu depan! 😏`)] });
        }
      } catch(e) { console.error("Pajak error:", e.message); }
    }, PAJAK_INTERVAL);

    // ── Streak Grup — cek setiap menit, reset tepat jam 23:00 ───────────────
    const GSPATH = path.join(__dirname, "../data/groupstreak.json");
    const loadGS = () => { try { return JSON.parse(fs.readFileSync(GSPATH,"utf8")); } catch { return {}; } };
    const saveGS = d  => fs.writeFileSync(GSPATH, JSON.stringify(d, null, 2));
    const { updateChannelName } = require("../commands/fun/streakgrup");

    setInterval(async () => {
      const now     = new Date();
      const isReset = now.getHours() === 23 && now.getMinutes() === 0; // tepat jam 23:00
      const gs      = loadGS();

      for (const [gid, gd] of Object.entries(gs)) {
        if (!gd?.active || !gd?.channelId) continue;

        const guild = client.guilds.cache.get(gid);
        const ch    = guild?.channels.cache.get(gd.channelId);

        // Selalu update nama channel supaya konsisten
        if (ch) await updateChannelName(ch, gd).catch(() => {});

        // Reset hanya di jam 23:00 dan belum reset hari ini
        if (!isReset) continue;
        const todayStr    = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
        if (gd.lastResetDay === todayStr) continue; // sudah reset hari ini

        const ok = (gd.usersToday || []).length >= 2;

        if (ok) {
          gd.streak = (gd.streak || 0) + 1;
          if (ch) {
            const tier = gd.streak >= 100 ? "🌋🔥🌋" : gd.streak >= 30 ? "⚡🔥⚡" : gd.streak >= 14 ? "🔥🔥🔥" : gd.streak >= 7 ? "🔥🔥" : "🔥";
            await ch.send({ embeds: [new EmbedBuilder()
              .setColor(0xff4500)
              .setTitle(`${tier} STREAK BERLANJUT! ${tier}`)
              .setDescription(
                `# 🔥 ${gd.streak} Hari!\n\n` +
                `Server berhasil mempertahankan streak hari ini!\n` +
                `**${(gd.usersToday||[]).length} orang** aktif hari ini.\n\n` +
                `_Besok harus ada minimal 2 orang kirim pesan sebelum jam 23:00 ya!_`
              )
            ]}).catch(() => {});
          }
        } else {
          const lamanya = gd.streak || 0;
          gd.streak = 0;
          if (ch && lamanya > 0) {
            await ch.send({ embeds: [new EmbedBuilder()
              .setColor(0xed4245)
              .setTitle("💔 STREAK PUTUS!")
              .setDescription(
                `Streak **${lamanya} hari** hancur karena tidak ada yang cukup aktif hari ini...\n\n` +
                `😭 Cuma **${(gd.usersToday||[]).length}/2** orang yang kirim pesan.\n\n` +
                `*Yuk mulai lagi dari awal! Jangan malas!*`
              )
            ]}).catch(() => {});
          }
        }

        gd.usersToday  = [];
        gd.lastReset   = Date.now();
        gd.lastResetDay = todayStr;
        gs[gid] = gd;

        // Update nama channel ke 🩶 setelah reset
        if (ch) await updateChannelName(ch, gd).catch(() => {});
      }
      saveGS(gs);
    }, 60_000); // cek tiap menit
  },
};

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

    // Stats channel — update tiap 10 menit
    const { updateStats }  = require("../commands/admin/statschannel");
    const { loadConfig }   = require("../utils/config");
    setInterval(async () => {
      for (const guild of client.guilds.cache.values()) {
        const cfg = loadConfig(guild.id);
        if (cfg.statsChannel) await updateStats(guild, cfg);
      }
    }, 10 * 60 * 1000);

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

    // ── Pajak Koin — potong 1-2% koin idle setiap 7 hari ────────────────────
    const fs   = require("fs");
    const path = require("path");
    const EDATA = path.join(__dirname, "../data/economy.json");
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
  },
};

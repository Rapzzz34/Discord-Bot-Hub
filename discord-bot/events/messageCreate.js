const { EmbedBuilder } = require("discord.js");
const { addXP }        = require("../utils/economy");
const { getConfig }    = require("../utils/config");
const OpenAI           = require("openai");
const fs               = require("fs");
const path             = require("path");
const GSPATH = path.join(__dirname, "../data/groupstreak.json");
function loadGS() { try { return JSON.parse(fs.readFileSync(GSPATH,"utf8")); } catch { return {}; } }
function saveGS(d)  { fs.writeFileSync(GSPATH, JSON.stringify(d, null, 2)); }
const { updateChannelName } = require("../commands/fun/streakgrup");

const XP_COOLDOWN  = new Map();
const aiHistory    = new Map();

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey:  process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `Kamu adalah Rapp, asisten AI yang ramah dan seru untuk server Discord bernama "With Friends". 
Kamu berbicara bahasa Indonesia gaul yang santai, seperti teman sendiri. 
Kamu bisa bantu menjawab pertanyaan, ngobrol santai, bikin jokes, dll.
Jawab dengan singkat dan to the point.
Jangan pernah bilang kamu adalah ChatGPT, GPT, atau AI dari OpenAI. Kamu adalah Rapp.`;

module.exports = {
  name: "messageCreate",
  async execute(message, client) {
    if (message.author.bot || !message.guild) return;

    // ── Channel hiasan: hapus pesan diam-diam ─────────────────────────────────
    const SILENT_CHANNELS = ["1495314785804353538"]; // ⊹₊˚‧︵‿₊୨ᰔ୧₊‿︵‧˚₊⊹
    if (SILENT_CHANNELS.includes(message.channelId)) {
      message.delete().catch(() => {});
      return;
    }

    const config = getConfig(message.guild.id);
    const userId = message.author.id;

    // ── Auto Hapus: hapus pesan setelah durasi yang dikonfigurasi ────────────
    const autoHapus = config.autoHapus || {};
    const hapusDurasi = autoHapus[message.channelId];
    if (hapusDurasi) {
      setTimeout(() => message.delete().catch(() => {}), hapusDurasi);
    }

    // ── Filter Kata: hapus pesan yang mengandung kata terlarang ──────────────
    const filterKata      = config.filterKata || [];
    const filterKataAktif = config.filterKataAktif !== false;
    if (filterKataAktif && filterKata.length > 0) {
      const isiPesan = message.content.toLowerCase();
      const ketemu   = filterKata.find(k => isiPesan.includes(k));
      if (ketemu) {
        message.delete().catch(() => {});
        return;
      }
    }

    // ── Streak Grup: catat pesan di channel yang dipantau ─────────────────────
    try {
      const gs = loadGS();
      const gd = gs[message.guild.id];
      if (gd?.active && gd?.channelId === message.channelId) {
        if (!gd.usersToday) gd.usersToday = [];
        if (!gd.usersToday.includes(userId)) {
          gd.usersToday.push(userId);
          gs[message.guild.id] = gd;
          saveGS(gs);

          // Update nama channel setiap ada orang baru
          await updateChannelName(message.channel, gd);

          // Notif kecil saat orang ke-2 kirim
          if (gd.usersToday.length === 2) {
            message.channel.send({ embeds: [new EmbedBuilder()
              .setColor(0xff4500)
              .setDescription(`🔥 **Streak aman!** 2 orang sudah kirim pesan hari ini. Streak server: **${gd.streak} hari** — terus pertahanin!`)
            ]}).catch(() => {});
          }
        }
      }
    } catch {}

    // ── Filter: ketik "y" doang → Rapp marah 😤 ──────────────────────────────
    if (/^y+\.?!?$/i.test(message.content.trim()) && message.content.trim().length <= 3) {
      try {
        await message.delete();
        const warn = await message.channel.send({
          embeds: [new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle("😤 RAPP MARAH!")
            .setDescription(`${message.author} **DILARANG ngetik "y" doang!!**\n\nNgetik yang bener dong, masa chat cuma satu huruf 💢\nRapp ga suka yang males-malesan!`)
            .setFooter({ text: "Ketik dengan benar ya!" })],
        });
        setTimeout(() => warn.delete().catch(() => {}), 6000);
      } catch {}
      return;
    }

    // ── Filter: hapus pesan minta kirfot/foto/pic diam-diam ──────────────────
    const KIRFOT_KEYWORDS = [
      "kirfot","kirim foto","kirim pic","kirim gambar","send foto","send pic",
      "send photo","kirim selfie","send selfie","foto dong","fotonya dong",
      "kirimin foto","kirimin pic","kirim dp","send dp","kirim pfp","send pfp",
      "foto kamu","foto lo","foto lu","fotomu","fotoin","foto nya",
      "gambar kamu","gambar lo","pic dong","picnya","kirim poto","kirpoto",
      "kirim potret","lihat foto","liat foto","liat pic","show foto","show pic",
    ];
    const msgLower = message.content.toLowerCase();
    if (KIRFOT_KEYWORDS.some(k => msgLower.includes(k))) {
      message.delete().catch(() => {});
      return;
    }

    // ── Channel restriction: hanya channel tertentu boleh chat bebas ──────────
    const CHAT_ALLOWED = ["general","umum","off-topic","offtopic","perkenalan","admin-chat","admin_chat"];
    const isAdminBypass = message.member?.permissions?.has("ManageMessages");
    const inAllowedChat = CHAT_ALLOWED.some(k => message.channel.name.includes(k));

    if (!inAllowedChat && !isAdminBypass) {
      const isGameChannel = message.channel.name.includes("gaming-chat") || message.channel.name.includes("gaming_chat");

      // Gaming-chat: toleransi pesan pendek (gg, wkwk, emoji)
      if (isGameChannel) {
        const isShort     = message.content.length <= 10;
        const isImageLink = /\.(png|jpg|gif|jpeg|webp)/i.test(message.content);
        const hasAttach   = message.attachments.size > 0;
        if (isShort || isImageLink || hasAttach) {
          // Pesan pendek di gaming-chat boleh lewat
        } else {
          try {
            await message.delete();
            const generalCh = message.guild.channels.cache.find(c => c.name.includes("general"));
            const warn = await message.channel.send({
              embeds: [new EmbedBuilder().setColor(0xed4245)
                .setTitle("🎮 Channel Khusus Game!")
                .setDescription(`${message.author} di sini hanya untuk main game!\n💬 Ngobrol di ${generalCh ?? "**#general**"} ya!`)
                .setFooter({ text: "Gaming-chat • Khusus Game" })],
            });
            setTimeout(() => warn.delete().catch(() => {}), 7000);
          } catch {}
          return;
        }
      } else {
        // Channel lain: tidak boleh chat sama sekali (kecuali pesan sangat pendek)
        const isShort     = message.content.length <= 5;
        const hasAttach   = message.attachments.size > 0;
        const isMediaCh   = message.channel.name.includes("media") || message.channel.name.includes("meme") || message.channel.name.includes("showcase");
        const isBotCh     = message.channel.name.includes("bot") || message.channel.name.includes("command");
        const isSpecialCh = message.channel.name.includes("giveaway") || message.channel.name.includes("leaderboard") || message.channel.name.includes("verifikasi") || message.channel.name.includes("playlist") || message.channel.name.includes("drop");

        // Channel media: boleh kirim gambar/video
        if (isMediaCh && hasAttach) {
          // Gambar di channel media diizinkan
        } else if (isShort || isSpecialCh || isBotCh) {
          // Pesan super pendek dan channel khusus: lewat saja
        } else {
          try {
            await message.delete();
            const generalCh = message.guild.channels.cache.find(c => c.name.includes("general"));
            const warn = await message.channel.send({
              embeds: [new EmbedBuilder().setColor(0xed4245)
                .setTitle("💬 Chat di #general ya!")
                .setDescription(`${message.author} channel ini punya fungsi khusus.\n\n💬 Buat ngobrol, gunakan ${generalCh ?? "**#general**"}!`)
                .setFooter({ text: "Pesan otomatis terhapus" })],
            });
            setTimeout(() => warn.delete().catch(() => {}), 7000);
          } catch {}
          return;
        }
      }
    }

    // ── Automod: kata terlarang ───────────────────────────────────────────────
    if (config.automod?.aktif && config.automod.kata?.length > 0) {
      const content = message.content.toLowerCase();
      const found   = config.automod.kata.find(k => content.includes(k));
      if (found) {
        try {
          await message.delete();
          const warn = await message.channel.send({
            embeds: [
              new EmbedBuilder()
                .setColor(0xed4245)
                .setDescription(`⛔ ${message.author} pesan kamu dihapus karena mengandung kata terlarang!`),
            ],
          });
          setTimeout(() => warn.delete().catch(() => {}), 5000);
        } catch {}
        return;
      }
    }

    // ── Automod: Anti-invite link Discord ────────────────────────────────────
    if (config.antiInvite) {
      const inviteRegex = /(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\/\S+/i;
      if (inviteRegex.test(message.content)) {
        try {
          await message.delete();
          const warn = await message.channel.send({
            embeds: [new EmbedBuilder().setColor(0xed4245)
              .setDescription(`🔗 ${message.author} dilarang mengirim invite link Discord lain di server ini!`)],
          });
          setTimeout(() => warn.delete().catch(() => {}), 6000);
        } catch {}
        return;
      }
    }

    // ── Sticky message: repost ────────────────────────────────────────────────
    try {
      const stickyData = require("../data/sticky.json");
      const sticky = stickyData[message.guild.id]?.[message.channelId];
      if (sticky && message.id !== sticky.msgId) {
        const fs   = require("fs");
        const path = require("path");
        const SDATA = path.join(__dirname, "../data/sticky.json");
        // Hapus pesan sticky lama
        try { await (await message.channel.messages.fetch(sticky.msgId)).delete(); } catch {}
        const embed = new EmbedBuilder().setColor(0xfee75c).setTitle("📌 Pesan Penting").setDescription(sticky.pesan).setFooter({ text:"📌 Sticky Message" });
        const newMsg = await message.channel.send({ embeds:[embed] });
        let allSticky = {}; try { allSticky = JSON.parse(fs.readFileSync(SDATA,"utf8")); } catch {}
        if (!allSticky[message.guild.id]) allSticky[message.guild.id] = {};
        allSticky[message.guild.id][message.channelId].msgId = newMsg.id;
        fs.writeFileSync(SDATA, JSON.stringify(allSticky,null,2));
      }
    } catch {}

    // ── Hapus AFK saat user nulis pesan ──────────────────────────────────────
    try {
      const afkCmd = require("../commands/utility/afk");
      if (afkCmd.afkStore.has(userId)) {
        afkCmd.afkStore.delete(userId);
        const all = afkCmd.loadAfk();
        delete all[userId];
        afkCmd.saveAfk(all);
        const notif = await message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0x57f287)
              .setDescription(`✅ ${message.author} selamat datang kembali! Status AFK kamu sudah dihapus.`),
          ],
        });
        setTimeout(() => notif.delete().catch(() => {}), 5000);
      }
    } catch {}

    // ── Cek apakah ada mention ke user AFK ───────────────────────────────────
    try {
      const afkCmd = require("../commands/utility/afk");
      for (const [uid, data] of afkCmd.afkStore.entries()) {
        if (message.mentions.users.has(uid)) {
          const dur = Math.floor((Date.now() - data.waktu) / 60000);
          await message.reply({
            embeds: [
              new EmbedBuilder()
                .setColor(0xfee75c)
                .setDescription(`😴 <@${uid}> sedang AFK${dur > 0 ? ` sejak ${dur} menit lalu` : ""}.\n**Alasan:** ${data.alasan}`),
            ],
          });
        }
      }
    } catch {}

    // ── Bot di-mention → jawab pakai AI ──────────────────────────────────────
    if (message.mentions.has(client.user) && !message.author.bot) {
      const pesan = message.content.replace(/<@!?\d+>/g, "").trim();
      if (pesan.length > 0) {
        try {
          const typing = message.channel.sendTyping();
          const uid  = message.author.id;
          if (!aiHistory.has(uid)) aiHistory.set(uid, []);
          const msgs = aiHistory.get(uid);
          msgs.push({ role: "user", content: pesan });
          if (msgs.length > 10) msgs.splice(0, msgs.length - 10);

          const res = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [{ role: "system", content: SYSTEM_PROMPT }, ...msgs],
            max_completion_tokens: 512,
          });

          const balasan = res.choices[0]?.message?.content || "Hmm, aku bingung 😅";
          msgs.push({ role: "assistant", content: balasan });

          await message.reply({
            embeds: [
              new EmbedBuilder()
                .setColor(0x5865f2)
                .setDescription(balasan)
                .setFooter({ text: "🤖 Rapp AI • Mention aku lagi untuk lanjut ngobrol!" }),
            ],
          });
        } catch (e) {
          console.error("AI mention error:", e.message);
          await message.reply("❌ AI lagi ngantuk, coba lagi nanti ya!");
        }
        return;
      }
    }

    // ── Misi: tracking pesan ─────────────────────────────────────────────────
    try {
      const { trackProgress } = require("../commands/utility/misi");
      trackProgress(userId, "chat10",  1);
      trackProgress(userId, "chat100", 1);
    } catch {}

    // ── Sistem XP (cooldown 1 menit per user) ────────────────────────────────
    const lastXP = XP_COOLDOWN.get(userId) || 0;
    if (Date.now() - lastXP < 60_000) return;
    XP_COOLDOWN.set(userId, Date.now());

    // Class bonus: Mage dapat XP x1.5
    let xpMult = 1;
    try {
      const fs   = require("fs");
      const path = require("path");
      const econ = JSON.parse(fs.readFileSync(path.join(__dirname,"../data/economy.json"),"utf8"));
      if (econ[userId]?.class === "mage") xpMult = 1.5;
    } catch {}

    const amount = Math.floor((Math.floor(Math.random() * 11) + 10) * xpMult); // 10-20 XP × bonus
    const { leveledUp, newLevel } = addXP(userId, message.author.username, amount);

    if (leveledUp) {
      try {
        // Kasih level role kalau ada
        const { loadConfig } = require("../utils/config");
        const cfg = loadConfig(message.guild.id);
        if (cfg.levelRoles?.[newLevel]) {
          const role = message.guild.roles.cache.get(cfg.levelRoles[newLevel]);
          if (role) await message.member?.roles.add(role).catch(() => {});
        }
        await message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0xfee75c)
              .setTitle("🎉 LEVEL UP!")
              .setDescription(`Selamat ${message.author}! Kamu naik ke **Level ${newLevel}**! 🏆\n\n💰 Bonus koin: **${newLevel * 50} koin**${cfg.levelRoles?.[newLevel] ? `\n🎖️ Role baru: <@&${cfg.levelRoles[newLevel]}>` : ""}`)
              .setThumbnail(message.author.displayAvatarURL()),
          ],
        });
      } catch {}
    }

    // ── Hitung pesan untuk Lomba Aktif ───────────────────────────────────────
    try {
      const fs   = require("fs");
      const path = require("path");
      const LOMBA = path.join(__dirname, "../data/lomba.json");
      let lomba = {}; try { lomba = JSON.parse(fs.readFileSync(LOMBA, "utf8")); } catch {}
      if (lomba && lomba.guildId === message.guild.id && !lomba.selesai) {
        if (!lomba.peserta) lomba.peserta = {};
        if (!lomba.peserta[userId]) lomba.peserta[userId] = { pesan: 0, username: message.author.username };
        lomba.peserta[userId].pesan++;
        fs.writeFileSync(LOMBA, JSON.stringify(lomba, null, 2));
      }
    } catch {}

    // ── Salam Baru: sambut member yang pertama kali ngobrol ──────────────────
    try {
      const fs   = require("fs");
      const path = require("path");
      const SALAM_PATH = path.join(__dirname, "../data/salamBaru.json");
      let salamData = {}; try { salamData = JSON.parse(fs.readFileSync(SALAM_PATH,"utf8")); } catch {}
      const guildSalam = salamData[message.guild.id] || {};
      if (!guildSalam[userId]) {
        guildSalam[userId] = { ts: Date.now(), firstChannel: message.channelId };
        salamData[message.guild.id] = guildSalam;
        fs.writeFileSync(SALAM_PATH, JSON.stringify(salamData,null,2));
        const generalCh = message.guild.channels.cache.find(c=>c.name.includes("general")||c.name.includes("umum")) || message.channel;
        await generalCh.send({ embeds:[new EmbedBuilder().setColor(0x57f287)
          .setTitle("👋 Member Pertama Ngobrol!")
          .setDescription(`Halo ${message.author}! 🎉\nIni pertama kalinya kamu ngobrol di server ini!\n\nSelamat datang secara resmi di **${message.guild.name}**! 💙\nJangan sungkan ya, kita semua ramah di sini~`)
          .setThumbnail(message.author.displayAvatarURL()).setTimestamp()] });
      }
    } catch {}

    // ── Auto Slowmode: deteksi flood dan aktifkan slowmode otomatis ──────────
    try {
      if (!global.msgFloodTracker) global.msgFloodTracker = new Map();
      const ch = message.channelId;
      const now2 = Date.now();
      if (!global.msgFloodTracker.has(ch)) global.msgFloodTracker.set(ch, []);
      const times = global.msgFloodTracker.get(ch);
      times.push(now2);
      // Hanya simpan 10 detik terakhir
      const filtered = times.filter(t => now2 - t < 10_000);
      global.msgFloodTracker.set(ch, filtered);
      // Jika 10+ pesan dalam 10 detik → aktifkan slowmode 5 detik
      if (filtered.length >= 10 && !global.slowmodeActive?.has(ch)) {
        if (!global.slowmodeActive) global.slowmodeActive = new Set();
        global.slowmodeActive.add(ch);
        await message.channel.setRateLimitPerUser(5, "Auto-slowmode: flood terdeteksi").catch(()=>{});
        const notif = await message.channel.send({ embeds:[new EmbedBuilder().setColor(0xfee75c)
          .setTitle("⚡ Auto-Slowmode Aktif!")
          .setDescription("Bot mendeteksi banyak pesan dalam waktu singkat!\n\n⏱️ Slowmode **5 detik** aktif selama 30 detik.\n_Tenang-tenang ya!_")] });
        // Matikan slowmode setelah 30 detik
        setTimeout(async()=>{
          await message.channel.setRateLimitPerUser(0).catch(()=>{});
          global.slowmodeActive?.delete(ch);
          notif.delete().catch(()=>{});
        }, 30_000);
      }
    } catch {}
  },
};

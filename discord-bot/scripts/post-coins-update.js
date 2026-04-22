require("dotenv").config();
const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");
const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const GUILD_ID = process.env.DISCORD_GUILD_ID;

client.once("ready", async () => {
  const guild = await client.guilds.fetch(GUILD_ID);
  const ch = guild.channels.cache.find(c => c.name.toLowerCase().includes("update-bot") || c.name.toLowerCase().includes("update"));
  if (!ch) { console.error("❌ Channel tidak ditemukan"); return process.exit(1); }

  await ch.send({ embeds: [new EmbedBuilder().setColor(0x23272a).setDescription("📅 **22 April 2026** — `v1.3 — Reward Game`")] });

  await ch.send({ embeds: [new EmbedBuilder().setColor(0x57f287)
    .setTitle("🔺 BUFF — Reward Koin untuk 15 Game")
    .setDescription(
      "Semua game kompetitif sekarang kasih koin kalau menang!\n\n" +
      "**🏆 Game Skor (Podium 🥇🥈🥉):**\n" +
      "> 🎬 `/tebakfilm` — 🥇 +80 🥈 +40 🥉 +20 koin\n" +
      "> 🐾 `/tebaksuara` — 🥇 +70 🥈 +35 🥉 +15 koin\n" +
      "> ⌨️ `/balapketik` — 🥇 +100 🥈 +50 🥉 +25 koin\n" +
      "> 🧠 `/triviabattle` — 🥇 +80 🥈 +40 🥉 +20 koin\n" +
      "> ⚡ `/katakilat` — 🥇 +80 🥈 +40 🥉 +20 koin\n" +
      "> 🔀 `/susunkata` — 🥇 +80 🥈 +40 🥉 +20 koin\n" +
      "> 🚨 `/rebut` — 🥇 +90 🥈 +45 🥉 +20 koin\n" +
      "> ✋ `/katatabu` — 🥇 +80 🥈 +40 🥉 +20 koin\n" +
      "> 🔗 `/akordkata` — 🥇 +70 🥈 +35 🥉 +15 koin\n" +
      "> ✊ `/rpstournament` — 🥇 +90 🥈 +45 🥉 +20 koin\n\n" +
      "**🎯 Game Bertahan (1 Pemenang):**\n" +
      "> 🔢 `/pompom` — Pemenang +75 koin\n" +
      "> 💣 `/bomwaktu` — Pemenang +75 koin\n" +
      "> 🎲 `/ulartangga` — Pemenang +80 koin\n" +
      "> 🟡 `/kolom` — Pemenang +70 koin\n\n" +
      "**🕵️ Game Peran:**\n" +
      "> 🔍 `/detektifkata` — Warga menang: semua +25 koin | Spy lolos: spy +60 koin\n\n" +
      "💬 **Alasan:** _Semua game baru sebelumnya tidak kasih reward. Nilai reward sengaja kecil supaya tidak inflasi — tetap kompetitif tapi ekonomi server tetap sehat!_"
    )
    .setTimestamp()
    .setFooter({ text: "v1.3 — Reward Game" })
  ]});

  console.log("✅ Update diposting!");
  process.exit(0);
});

client.login(process.env.DISCORD_TOKEN);

require("dotenv").config();
const { Client, GatewayIntentBits } = require("discord.js");
const https = require("https");
const http  = require("http");

// ══════════════════════════════════════════════════════════════════
//  ✏️  EDIT BAGIAN INI SESUAI KEBUTUHAN
// ══════════════════════════════════════════════════════════════════

const CONFIG = {
  // Username baru bot — isi string, atau null kalau tidak mau ganti
  // ⚠️  Discord limit: max 2x ganti username per jam
  username: null,  // contoh: "Rapp"

  // Avatar baru — isi URL gambar (jpg/png/gif), atau null kalau tidak mau ganti
  // Bisa juga path file lokal, contoh: "./avatar.png"
  avatar: null,  // contoh: "https://i.imgur.com/xxxxx.png"

  // Banner baru (opsional, perlu bot verified) — null kalau tidak pakai
  banner: null,
};

// ══════════════════════════════════════════════════════════════════

async function downloadImage(url) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith("https") ? https : http;
    mod.get(url, (res) => {
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end",  () => resolve(Buffer.concat(chunks)));
      res.on("error", reject);
    }).on("error", reject);
  });
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once("ready", async () => {
  console.log(`✅ Login sebagai: ${client.user.tag}`);
  console.log(`🆔 Bot ID: ${client.user.id}`);
  console.log("─────────────────────────────────");

  let changed = false;

  try {
    // Ganti username
    if (CONFIG.username && CONFIG.username !== client.user.username) {
      await client.user.setUsername(CONFIG.username);
      console.log(`✅ Username berhasil diubah → ${CONFIG.username}`);
      changed = true;
    } else if (CONFIG.username) {
      console.log(`ℹ️  Username sudah "${CONFIG.username}", tidak perlu diubah`);
    }

    // Ganti avatar
    if (CONFIG.avatar) {
      let avatarData = CONFIG.avatar;
      if (CONFIG.avatar.startsWith("http")) {
        console.log("⏳ Mengunduh gambar avatar...");
        avatarData = await downloadImage(CONFIG.avatar);
      }
      await client.user.setAvatar(avatarData);
      console.log("✅ Avatar berhasil diubah!");
      changed = true;
    }

    // Ganti banner
    if (CONFIG.banner) {
      let bannerData = CONFIG.banner;
      if (CONFIG.banner.startsWith("http")) {
        console.log("⏳ Mengunduh gambar banner...");
        bannerData = await downloadImage(CONFIG.banner);
      }
      await client.user.setBanner(bannerData);
      console.log("✅ Banner berhasil diubah!");
      changed = true;
    }

    if (!changed) {
      console.log("⚠️  Tidak ada yang diubah.");
      console.log("   Edit file ini dan isi CONFIG.username / CONFIG.avatar dulu!");
    } else {
      console.log("─────────────────────────────────");
      console.log("🎉 Profil bot berhasil diperbarui!");
    }

  } catch (err) {
    console.error("❌ Error:", err.message);
    if (err.message?.includes("USERNAME_TOO_MANY_USERS")) {
      console.error("   Username ini sudah dipakai banyak orang, coba yang lain.");
    }
    if (err.message?.includes("rate limit")) {
      console.error("   Kena rate limit! Tunggu beberapa menit lalu coba lagi.");
    }
  }

  process.exit(0);
});

client.login(process.env.DISCORD_TOKEN);

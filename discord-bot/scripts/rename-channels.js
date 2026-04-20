require("dotenv").config();
const { Client, GatewayIntentBits } = require("discord.js");

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Peta rename: id → nama baru
const RENAME_MAP = {
  // ── CATEGORIES ────────────────────────────────────────────────────────────
  "1495344648338673684": "✦  informasi",
  "1495344652331651143": "✦  verifikasi",
  "1495344655779500152": "✦  obrolan",
  "1495344661663842428": "✦  musik",
  "1495344664893460492": "✦  gaming",
  "1495344673156235264": "✦  komunitas",
  "1495344676675256410": "✦  voice channels",
  "1495344683428348024": "✦  admin only",

  // ── TEXT CHANNELS ─────────────────────────────────────────────────────────
  // Informasi
  "1495344649185787954": "📣・pengumuman",
  "1495344649928441926": "📋・peraturan",
  "1495344650699931668": "🎉・giveaway",
  "1495344651144794114": "📰・berita",
  "1495636529060511794": "🎁・drop-hadiah",

  // Verifikasi
  "1495344653137084456": "🔑・verifikasi",

  // Obrolan
  "1495344654118420690": "👋・perkenalan",
  "1495344654919667842": "🎭・pilih-role",
  "1495344656521625710": "💬・general",
  "1495344657737977866": "😂・meme",
  "1495344658690347059": "🖼️・media",
  "1495344660107759687": "🌏・off-topic",

  // Musik
  "1495344662787919932": "🎵・music-bot",
  "1495344663605809262": "🎶・request-lagu",
  "1495344664386080888": "📻・playlist",

  // Gaming
  "1495344666210471997": "🎮・gaming-chat",
  "1495344668580380763": "🔍・cari-squad",

  // Komunitas
  "1495344672112119840": "🏆・leaderboard",
  "1495344674418724935": "🎂・ulang-tahun",
  "1495344675312242789": "🌟・showcase",

  // Admin
  "1495344684648632462": "📋・admin-chat",
  "1495344685575704689": "📊・log-server",
  "1495344685978484918": "🤖・bot-commands",
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

client.once("ready", async () => {
  const guild = client.guilds.cache.get(process.env.DISCORD_GUILD_ID);
  if (!guild) { console.log("Guild not found"); process.exit(1); }

  let ok = 0, fail = 0;
  for (const [id, newName] of Object.entries(RENAME_MAP)) {
    const ch = guild.channels.cache.get(id);
    if (!ch) { console.log(`⚠️  Channel ${id} tidak ditemukan`); fail++; continue; }
    try {
      await ch.setName(newName, "Rename estetik by Rapp");
      console.log(`✅ ${ch.name} → ${newName}`);
      ok++;
    } catch (e) {
      console.log(`❌ Gagal rename ${id}: ${e.message}`);
      fail++;
    }
    await sleep(1200); // hindari rate limit
  }
  console.log(`\nSelesai! ✅ ${ok} berhasil | ❌ ${fail} gagal`);
  process.exit(0);
});

client.login(process.env.DISCORD_TOKEN);

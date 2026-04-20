const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs   = require("fs");
const path = require("path");

const AFK_FILE = path.join(__dirname, "../../data/afk.json");

function loadAfk() {
  try { return JSON.parse(fs.readFileSync(AFK_FILE, "utf8")); } catch { return {}; }
}

function saveAfk(data) {
  try {
    fs.mkdirSync(path.dirname(AFK_FILE), { recursive: true });
    fs.writeFileSync(AFK_FILE, JSON.stringify(data, null, 2));
  } catch {}
}

// afkStore in-memory (untuk cepat) + sync ke file
const afkStore = new Map();

// Load dari file saat startup
const saved = loadAfk();
for (const [uid, data] of Object.entries(saved)) {
  afkStore.set(uid, data);
}

module.exports.afkStore = afkStore;
module.exports.loadAfk  = loadAfk;
module.exports.saveAfk  = saveAfk;

module.exports.data = new SlashCommandBuilder()
  .setName("afk")
  .setDescription("😴 Set status AFK kamu")
  .addStringOption(o => o.setName("alasan").setDescription("Kenapa AFK? (opsional)"));

module.exports.execute = async function (interaction) {
  try {
    const alasan = interaction.options.getString("alasan") || "Tidak ada alasan";
    const data   = { alasan, waktu: Date.now(), username: interaction.user.username };

    afkStore.set(interaction.user.id, data);
    const all = loadAfk();
    all[interaction.user.id] = data;
    saveAfk(all);

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xfee75c)
          .setTitle("😴 Kamu Sekarang AFK")
          .setDescription(`Alasan: **${alasan}**\n\nBot akan kasih tau orang yang mention kamu!\nKetik chat apapun untuk balik dari AFK.`)
          .setFooter({ text: "AFK aktif • Sampai ketemu lagi!" }),
      ],
    });
  } catch (e) {
    console.error("AFK error:", e.message);
    try { await interaction.reply({ content: "❌ Gagal set AFK, coba lagi!", flags: 64 }); } catch {}
  }
};

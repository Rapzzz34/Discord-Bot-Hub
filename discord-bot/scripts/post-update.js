/**
 * Cara pakai:
 *   node scripts/post-update.js
 *
 * Edit bagian NEW_UPDATE di bawah sebelum dijalankan.
 * type: "buff" | "nerf" | "penyesuaian" | "baru" | "fix"
 */
require("dotenv").config();
const { Client, GatewayIntentBits, EmbedBuilder, PermissionFlagsBits } = require("discord.js");

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const GUILD_ID = process.env.DISCORD_GUILD_ID;

// ── ✏️ EDIT BAGIAN INI SEBELUM DIJALANKAN ───────────────────────────────────
const NEW_UPDATE = {
  versi: "v1.3 — Contoh",
  tanggal: new Date().toLocaleDateString("id-ID", { day:"numeric", month:"long", year:"numeric" }),
  type: "baru",           // "buff" | "nerf" | "penyesuaian" | "baru" | "fix"
  label: "🆕 FITUR BARU — Nama Fitur",
  items: [
    { e: "✨", t: "Deskripsi perubahan pertama" },
    { e: "🎮", t: "Deskripsi perubahan kedua" },
  ],
  alasan: "Alasan singkat kenapa ini dilakukan.",
};
// ────────────────────────────────────────────────────────────────────────────

const TYPE_COLOR = {
  nerf:        0xed4245,
  buff:        0x57f287,
  penyesuaian: 0xfee75c,
  baru:        0x5865f2,
  fix:         0x95a5a6,
};

client.once("ready", async () => {
  console.log(`✅ Bot login: ${client.user.tag}`);
  try {
    const guild = await client.guilds.fetch(GUILD_ID);
    const ch = guild.channels.cache.find(c =>
      c.name.toLowerCase().replace(/[^a-z]/g,"").includes("updatebot") ||
      c.name.toLowerCase().includes("update-bot")
    );
    if (!ch) { console.error("❌ Channel update-bot tidak ditemukan! Jalankan setup-channel-update.js dulu."); return process.exit(1); }

    const color = TYPE_COLOR[NEW_UPDATE.type] || 0x5865f2;
    const itemsText = NEW_UPDATE.items.map(i => `> ${i.e} ${i.t}`).join("\n");
    let desc = itemsText;
    if (NEW_UPDATE.alasan) desc += `\n\n💬 **Alasan:** _${NEW_UPDATE.alasan}_`;

    // Tanggal separator
    await ch.send({ embeds: [new EmbedBuilder().setColor(0x23272a).setDescription(`📅 **${NEW_UPDATE.tanggal}** — \`${NEW_UPDATE.versi}\``)] });

    // Entry update
    await ch.send({
      embeds: [
        new EmbedBuilder()
          .setColor(color)
          .setTitle(NEW_UPDATE.label)
          .setDescription(desc)
          .setTimestamp()
          .setFooter({ text: NEW_UPDATE.versi })
      ]
    });

    console.log(`✅ Update "${NEW_UPDATE.versi}" berhasil diposting ke #${ch.name}`);
    process.exit(0);
  } catch (e) {
    console.error("❌ Error:", e.message);
    process.exit(1);
  }
});

client.login(process.env.DISCORD_TOKEN);

const { EmbedBuilder } = require("discord.js");
const { addXP }        = require("../utils/economy");
const { getConfig }    = require("../utils/config");

const XP_COOLDOWN = new Map();

module.exports = {
  name: "messageCreate",
  async execute(message, client) {
    if (message.author.bot || !message.guild) return;

    const config = getConfig(message.guild.id);
    const userId = message.author.id;

    // ── Automod ───────────────────────────────────────────────────────────────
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

    // ── Hapus AFK saat user nulis pesan ──────────────────────────────────────
    try {
      const afkCmd = require("../commands/utility/afk");
      if (afkCmd.afkStore.has(userId)) {
        afkCmd.afkStore.delete(userId);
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

    // ── Sistem XP (cooldown 1 menit per user) ────────────────────────────────
    const lastXP = XP_COOLDOWN.get(userId) || 0;
    if (Date.now() - lastXP < 60_000) return;
    XP_COOLDOWN.set(userId, Date.now());

    const amount = Math.floor(Math.random() * 11) + 10; // 10-20 XP
    const { leveledUp, newLevel } = addXP(userId, message.author.username, amount);

    if (leveledUp) {
      try {
        await message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0xfee75c)
              .setTitle("🎉 LEVEL UP!")
              .setDescription(`Selamat ${message.author}! Kamu naik ke **Level ${newLevel}**! 🏆\n\n💰 Bonus koin: **${newLevel * 50} koin**`)
              .setThumbnail(message.author.displayAvatarURL()),
          ],
        });
      } catch {}
    }
  },
};

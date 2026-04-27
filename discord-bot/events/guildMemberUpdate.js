const { EmbedBuilder } = require("discord.js");
const { loadConfig }   = require("../utils/config");
const fs   = require("fs");
const path = require("path");
const EDATA = path.join(__dirname, "../data/economy.json");

module.exports = {
  name: "guildMemberUpdate",
  async execute(oldMember, newMember) {
    const config = loadConfig(newMember.guild.id);
    if (!config.boostChannelId) return;

    const wasBoost = !!oldMember.premiumSinceTimestamp;
    const isBoost  = !!newMember.premiumSinceTimestamp;

    // Mulai boost
    if (!wasBoost && isBoost) {
      const bonusKoin = config.boostBonusKoin ?? 500;
      const ch = newMember.guild.channels.cache.get(config.boostChannelId);

      // Kasih bonus koin
      if (bonusKoin > 0) {
        let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA, "utf8")); } catch {}
        const uid = newMember.user.id;
        if (!econ[uid]) econ[uid] = { coins: 0 };
        econ[uid].coins = (econ[uid].coins || 0) + bonusKoin;
        fs.writeFileSync(EDATA, JSON.stringify(econ, null, 2));
      }

      if (!ch) return;
      await ch.send({
        content: `<@${newMember.user.id}>`,
        embeds: [new EmbedBuilder()
          .setColor(0xf47fff)
          .setTitle("🚀 SERVER DI-BOOST!")
          .setDescription(
            `**${newMember.user.username}** baru saja boost server ini! 💜\n\n` +
            `Makasih banyak udah support server kita! Kamu yang terbaik! 🥺\n\n` +
            (bonusKoin > 0 ? `🎁 Hadiah: **+${bonusKoin} koin** langsung masuk ke saldo kamu!` : "")
          )
          .setThumbnail(newMember.user.displayAvatarURL({ dynamic: true }))
          .addFields(
            { name: "🚀 Total Boost Server", value: `${newMember.guild.premiumSubscriptionCount}`, inline: true },
            { name: "⭐ Level Boost",        value: `Level ${newMember.guild.premiumTier}`,          inline: true },
          )
          .setFooter({ text: "Terima kasih sudah mendukung server! 💜" })
          .setTimestamp()
        ],
      }).catch(() => {});
    }

    // Berhenti boost
    if (wasBoost && !isBoost) {
      const ch = newMember.guild.channels.cache.get(config.boostChannelId);
      if (!ch) return;
      await ch.send({
        embeds: [new EmbedBuilder()
          .setColor(0x99aab5)
          .setTitle("💔 Boost Berakhir")
          .setDescription(`**${newMember.user.username}** sudah tidak boost server lagi.\n\n_Kalau mau balik boost, kita tunggu ya! 💜_`)
          .setFooter({ text: `Total boost sekarang: ${newMember.guild.premiumSubscriptionCount}` })
          .setTimestamp()
        ],
      }).catch(() => {});
    }
  },
};

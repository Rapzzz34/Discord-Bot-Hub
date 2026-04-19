const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getUser, addCoins, setLastDaily } = require("../../utils/economy");

const COOLDOWN = 24 * 60 * 60 * 1000;

module.exports = {
  data: new SlashCommandBuilder()
    .setName("daily")
    .setDescription("💰 Klaim koin harian kamu!"),

  async execute(interaction) {
    const user    = getUser(interaction.user.id);
    const now     = Date.now();
    const elapsed = now - (user.lastDaily || 0);

    if (elapsed < COOLDOWN) {
      const sisa = COOLDOWN - elapsed;
      const jam  = Math.floor(sisa / 3600000);
      const mnt  = Math.floor((sisa % 3600000) / 60000);
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle("⏳ Sudah Klaim!")
            .setDescription(`Kamu sudah klaim hari ini!\n\nCoba lagi dalam **${jam} jam ${mnt} menit**.`)
        ],
        ephemeral: true,
      });
    }

    const bonus  = Math.floor(Math.random() * 401) + 100; // 100-500
    const streak = Math.floor(elapsed / COOLDOWN) === 1 ? (user.streak || 0) + 1 : 1;
    const extra  = streak >= 7 ? 200 : streak >= 3 ? 50 : 0;

    addCoins(interaction.user.id, bonus + extra);
    setLastDaily(interaction.user.id);
    const updated = getUser(interaction.user.id);

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xfee75c)
          .setTitle("💰 Daily Berhasil!")
          .setDescription(
            `Kamu dapat **${bonus} koin**!` +
            (extra > 0 ? `\n🔥 Streak ${streak} hari: **+${extra} bonus!**` : "") +
            `\n\n💼 Total sekarang: **${updated.coins} koin**`
          )
          .setFooter({ text: "Balik lagi besok ya!" }),
      ],
    });
  },
};

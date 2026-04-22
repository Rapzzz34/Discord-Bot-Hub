const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getUser, addCoins, setLastDaily } = require("../../utils/economy");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");

const COOLDOWN = 24 * 60 * 60 * 1000;

module.exports = {
  data: new SlashCommandBuilder()
    .setName("daily")
    .setDescription("💰 Klaim koin harian kamu! Streak berturut-turut dapat bonus!"),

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
            .setDescription(`Kamu sudah klaim hari ini!\n\nCoba lagi dalam **${jam} jam ${mnt} menit}**.\n\n🔥 Streak saat ini: **${user.streak||1} hari**`)
        ],
        ephemeral: true,
      });
    }

    const bonus  = Math.floor(Math.random() * 401) + 100; // 100-500
    const streak = Math.floor(elapsed / COOLDOWN) <= 1 ? (user.streak || 0) + 1 : 1;
    const extra  = streak >= 30 ? 500 : streak >= 14 ? 300 : streak >= 7 ? 200 : streak >= 3 ? 50 : 0;

    addCoins(interaction.user.id, bonus + extra);
    setLastDaily(interaction.user.id);

    // Simpan streak ke economy.json
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    const uid=interaction.user.id;
    if(!econ[uid])econ[uid]={coins:0};
    econ[uid].streak=streak;
    econ[uid].lastStreakTs=now;
    fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));

    const updated = getUser(interaction.user.id);

    const streakInfo = streak>=30?"🌟 30 hari streak! LUAR BIASA!":streak>=14?"💎 2 minggu streak! Mantap!":streak>=7?"🔥 7 hari streak! Keren!":streak>=3?"⚡ 3 hari streak!":"";
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xfee75c)
          .setTitle("💰 Daily Berhasil!")
          .setDescription(
            `Kamu dapat **${bonus} koin**!` +
            (extra > 0 ? `\n${streakInfo} Streak **${streak} hari**: **+${extra} bonus!**` : `\n🔥 Streak: **${streak} hari**`) +
            `\n\n💼 Total sekarang: **${updated.coins} koin**` +
            `\n\n_Streak bonus: 3hr +50, 7hr +200, 14hr +300, 30hr +500_`
          )
          .setFooter({ text: "Balik lagi besok ya! Jangan putus streak-nya!" }),
      ],
    });
  },
};

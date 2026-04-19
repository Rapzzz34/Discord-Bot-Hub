const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs   = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "../../data/economy.json");
const COOLDOWN = 4 * 60 * 60 * 1000; // 4 jam

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rampok")
    .setDescription("🔫 Coba rampok koin user lain! (bisa gagal dan kena denda)")
    .addUserOption(o => o.setName("target").setDescription("User yang mau dirampok").setRequired(true)),

  async execute(interaction) {
    const target = interaction.options.getUser("target");
    if (target.id === interaction.user.id)
      return interaction.reply({ content: "❌ Ngerampok diri sendiri? Logika mana logikaaaa 😂", ephemeral: true });
    if (target.bot)
      return interaction.reply({ content: "❌ Jangan rampok bot dong, kasian 🤖", ephemeral: true });

    let data = {};
    try { data = JSON.parse(fs.readFileSync(DATA, "utf8")); } catch {}

    const uid = interaction.user.id;
    const tid = target.id;

    if (!data[uid]) data[uid] = { xp: 0, level: 0, coins: 0, lastDaily: 0, lastRampok: 0 };
    if (!data[tid]) data[tid] = { xp: 0, level: 0, coins: 0, lastDaily: 0 };

    const sisa = COOLDOWN - (Date.now() - (data[uid].lastRampok || 0));
    if (sisa > 0) {
      const jam  = Math.floor(sisa / 3600000);
      const menit = Math.floor((sisa % 3600000) / 60000);
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xed4245)
          .setDescription(`⏰ Polisi lagi mencurigaimu! Tunggu **${jam}j ${menit}m** lagi.`)],
        ephemeral: true,
      });
    }

    const targetCoins = data[tid].coins || 0;
    if (targetCoins < 50)
      return interaction.reply({ content: "❌ Target lagi bokek banget, gak ada yang bisa dirampok 😅", ephemeral: true });

    data[uid].lastRampok = Date.now();

    const berhasil = Math.random() < 0.45; // 45% berhasil
    if (berhasil) {
      const pct   = 0.1 + Math.random() * 0.2; // 10–30%
      const curian = Math.floor(targetCoins * pct);
      data[uid].coins  += curian;
      data[tid].coins  -= curian;
      fs.writeFileSync(DATA, JSON.stringify(data, null, 2));

      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setColor(0xfee75c)
          .setTitle("🔫 RAMPOK BERHASIL!")
          .setDescription(`Kamu berhasil ngabisin dompet **${target.username}**!\n\n💸 Koin yang dicuri: **${curian.toLocaleString()} koin**\n💰 Koin kamu sekarang: **${data[uid].coins.toLocaleString()}**`)
          .setFooter({ text: "Jangan keseringan ya, bisa ketangkep! Cooldown 4 jam." })],
      });
    } else {
      const denda = Math.floor(50 + Math.random() * 100); // denda 50-150
      data[uid].coins = Math.max(0, (data[uid].coins || 0) - denda);
      fs.writeFileSync(DATA, JSON.stringify(data, null, 2));

      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setColor(0xed4245)
          .setTitle("👮 KETANGKEP POLISI!")
          .setDescription(`Rampokmu gagal! **${target.username}** berhasil kabur.\nKamu dikenakan denda **${denda} koin**.\n\n💰 Koin kamu sekarang: **${data[uid].coins.toLocaleString()}**`)
          .setFooter({ text: "Lebih baik kerja halal bro! Cooldown 4 jam." })],
      });
    }
  },
};

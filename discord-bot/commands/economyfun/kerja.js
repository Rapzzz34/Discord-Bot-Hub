const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getUser, addCoins } = require("../../utils/economy");
const fs   = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "../../data/economy.json");
const COOLDOWN = 2 * 60 * 60 * 1000; // 2 jam

const PEKERJAAN = [
  { nama: "Driver Ojol",       emoji: "🛵", min: 80,  max: 180 },
  { nama: "Barista Kafe",      emoji: "☕", min: 60,  max: 150 },
  { nama: "Streamer Gaming",   emoji: "🎮", min: 100, max: 250 },
  { nama: "Content Creator",   emoji: "📱", min: 90,  max: 220 },
  { nama: "Chef Warteg",       emoji: "🍳", min: 70,  max: 160 },
  { nama: "Developer Freelance",emoji: "💻",min: 120, max: 300 },
  { nama: "Pedagang Online",   emoji: "🛒", min: 80,  max: 200 },
  { nama: "Guru Les",          emoji: "📚", min: 75,  max: 170 },
  { nama: "Fotografer",        emoji: "📸", min: 100, max: 230 },
  { nama: "Desainer Grafis",   emoji: "🎨", min: 90,  max: 210 },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kerja")
    .setDescription("💼 Kerja dan dapetin koin! (cooldown 2 jam)"),

  async execute(interaction) {
    let data = {};
    try { data = JSON.parse(fs.readFileSync(DATA, "utf8")); } catch {}
    if (!data[interaction.user.id]) data[interaction.user.id] = { xp: 0, level: 0, coins: 0, lastDaily: 0, lastKerja: 0 };

    const lastKerja = data[interaction.user.id].lastKerja || 0;
    const sisa = COOLDOWN - (Date.now() - lastKerja);

    if (sisa > 0) {
      const jam  = Math.floor(sisa / 3600000);
      const menit = Math.floor((sisa % 3600000) / 60000);
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xed4245)
          .setDescription(`⏰ Kamu masih lelah! Istirahat dulu ya.\nBisa kerja lagi dalam **${jam}j ${menit}m**`)],
        ephemeral: true,
      });
    }

    const job   = PEKERJAAN[Math.floor(Math.random() * PEKERJAAN.length)];
    const bonus = data[interaction.user.id].level >= 10 ? 50 : 0;
    const earn  = Math.floor(Math.random() * (job.max - job.min + 1)) + job.min + bonus;

    data[interaction.user.id].lastKerja = Date.now();
    data[interaction.user.id].coins += earn;
    fs.writeFileSync(DATA, JSON.stringify(data, null, 2));

    await interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle(`${job.emoji} Kamu bekerja sebagai ${job.nama}!`)
        .setDescription(`Hasil kerja keras kamu: **+${earn} koin**${bonus ? ` _(+${bonus} bonus level)_` : ""}\n\n💰 Total koin: **${data[interaction.user.id].coins.toLocaleString()}**`)
        .setFooter({ text: "Bisa kerja lagi dalam 2 jam!" })],
    });
  },
};

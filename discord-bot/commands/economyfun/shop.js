const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs   = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "../../data/economy.json");

const SHOP_ITEMS = [
  { id: "badge_gamer",     nama: "🎮 Gamer",        harga: 200,  desc: "Badge buat yang doyan game" },
  { id: "badge_sultan",    nama: "👑 Sultan",        harga: 500,  desc: "Pamer ke semua orang" },
  { id: "badge_storyteller",nama:"📖 Storyteller",  harga: 300,  desc: "Master cerita server" },
  { id: "badge_legend",    nama: "🏆 Legend",        harga: 1000, desc: "Level dewa! Badge terlangka" },
  { id: "badge_cupid",     nama: "💘 Cupid",         harga: 350,  desc: "Jombloh sejati? Atau gebetan?" },
  { id: "badge_detective", nama: "🕵️ Detective",    harga: 400,  desc: "Jagoan Mafia/Werewolf" },
  { id: "badge_chef",      nama: "👨‍🍳 Chef",         harga: 250,  desc: "Jago masak, jago ngoding juga" },
  { id: "badge_alien",     nama: "👽 Alien",          harga: 750,  desc: "Bukan dari planet ini" },
];

module.exports = {
  shopItems: SHOP_ITEMS,
  data: new SlashCommandBuilder()
    .setName("shop")
    .setDescription("🏪 Lihat toko badge & item"),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("🏪 Toko Server — Beli dengan /beli")
      .setDescription("Badge tersimpan di profil kamu selamanya!")
      .setFooter({ text: "Gunakan /beli <id_badge> untuk membeli" });

    for (const item of SHOP_ITEMS) {
      embed.addFields({ name: `${item.nama} · ${item.harga} koin`, value: `\`${item.id}\` — ${item.desc}`, inline: true });
    }

    await interaction.reply({ embeds: [embed] });
  },
};

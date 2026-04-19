const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { shopItems } = require("./shop");
const fs   = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "../../data/economy.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("beli")
    .setDescription("🛒 Beli item dari toko")
    .addStringOption(o => o.setName("item").setDescription("ID item yang mau dibeli (lihat /shop)").setRequired(true)),

  async execute(interaction) {
    const itemId = interaction.options.getString("item").toLowerCase();
    const item   = shopItems.find(i => i.id === itemId);

    if (!item)
      return interaction.reply({ content: `❌ Item **${itemId}** nggak ada di toko! Cek /shop dulu.`, ephemeral: true });

    let data = {};
    try { data = JSON.parse(fs.readFileSync(DATA, "utf8")); } catch {}
    const uid = interaction.user.id;
    if (!data[uid]) data[uid] = { xp: 0, level: 0, coins: 0, lastDaily: 0, badges: [] };
    if (!data[uid].badges) data[uid].badges = [];

    if (data[uid].badges.includes(itemId))
      return interaction.reply({ content: `✅ Kamu udah punya badge **${item.nama}** ini!`, ephemeral: true });

    if ((data[uid].coins || 0) < item.harga)
      return interaction.reply({
        content: `❌ Koin kurang! Butuh **${item.harga}** tapi kamu cuma punya **${data[uid].coins || 0}**.`,
        ephemeral: true,
      });

    data[uid].coins -= item.harga;
    data[uid].badges.push(itemId);
    fs.writeFileSync(DATA, JSON.stringify(data, null, 2));

    await interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle(`🎉 Pembelian Berhasil!`)
        .setDescription(`Kamu membeli **${item.nama}**!\n\n💰 Sisa koin: **${data[uid].coins.toLocaleString()}**\n\nCek badge kamu dengan /profil`)],
    });
  },
};

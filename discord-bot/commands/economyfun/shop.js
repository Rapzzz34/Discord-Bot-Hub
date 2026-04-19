const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getUser } = require("../../utils/economy");

const SHOP_ITEMS = [
  { id: "badge_gamer",      nama: "🎮 Gamer",       harga: 200,  desc: "Buat yang doyan game" },
  { id: "badge_chef",       nama: "👨‍🍳 Chef",        harga: 250,  desc: "Jago masak, jago hidup" },
  { id: "badge_storyteller",nama: "📖 Storyteller",  harga: 300,  desc: "Master cerita server" },
  { id: "badge_cupid",      nama: "💘 Cupid",        harga: 350,  desc: "Jombloh sejati? Atau gebetan?" },
  { id: "badge_detective",  nama: "🕵️ Detective",   harga: 400,  desc: "Jagoan Mafia & Werewolf" },
  { id: "badge_sultan",     nama: "👑 Sultan",       harga: 500,  desc: "Tajir melintir, pamer ke semua" },
  { id: "badge_alien",      nama: "👽 Alien",        harga: 750,  desc: "Bukan dari planet ini" },
  { id: "badge_legend",     nama: "🏆 Legend",       harga: 1000, desc: "Badge terlangka, level dewa" },
];

module.exports = {
  shopItems: SHOP_ITEMS,
  data: new SlashCommandBuilder()
    .setName("shop")
    .setDescription("🏪 Lihat toko & cara beli badge"),

  async execute(interaction) {
    const u      = getUser(interaction.user.id);
    const koin   = u.coins || 0;

    const deskripsi = SHOP_ITEMS.map(item => {
      const bisa  = koin >= item.harga ? "✅" : "❌";
      const sudah = (u.badges || []).includes(item.id) ? " *(sudah punya)*" : "";
      return `${bisa} **${item.nama}**${sudah} — **${item.harga} koin**\n> ${item.desc}\n> Beli: \`/beli ${item.id}\``;
    }).join("\n\n");

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("🏪 Toko Server")
      .setDescription(deskripsi)
      .addFields({ name: "💰 Koin kamu", value: `**${koin.toLocaleString()} koin**`, inline: true })
      .setFooter({ text: "✅ = cukup koin  ❌ = belum cukup  |  Cek /profil untuk lihat badge kamu" });

    await interaction.reply({ embeds: [embed] });
  },
};

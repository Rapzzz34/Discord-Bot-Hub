const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getUser, xpNeeded } = require("../../utils/economy");
const { shopItems } = require("./shop");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("profil")
    .setDescription("👤 Lihat profil dan badge kamu")
    .addUserOption(o => o.setName("user").setDescription("User yang mau dilihat (opsional)")),

  async execute(interaction) {
    const target = interaction.options.getUser("user") || interaction.user;
    const u = getUser(target.id);

    const badges = (u.badges || []).map(id => {
      const item = shopItems.find(i => i.id === id);
      return item ? item.nama : id;
    });

    const xpBar = () => {
      const needed = xpNeeded(u.level);
      const filled = Math.round((u.xp / needed) * 10);
      return "█".repeat(filled) + "░".repeat(10 - filled) + ` ${u.xp}/${needed}`;
    };

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`👤 Profil ${target.username}`)
      .setThumbnail(target.displayAvatarURL())
      .addFields(
        { name: "⭐ Level",   value: `${u.level}`,                     inline: true },
        { name: "💰 Koin",    value: `${(u.coins || 0).toLocaleString()}`, inline: true },
        { name: "📊 XP",      value: xpBar(),                           inline: false },
        { name: "🏅 Badge",   value: badges.length ? badges.join("  ") : "_Belum punya badge. Cek /shop!_", inline: false },
      );

    await interaction.reply({ embeds: [embed] });
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

// Global AFK store (shared dengan event messageCreate)
const afkStore = new Map();
module.exports.afkStore = afkStore;

module.exports.data = new SlashCommandBuilder()
  .setName("afk")
  .setDescription("😴 Set status AFK kamu")
  .addStringOption(o => o.setName("alasan").setDescription("Kenapa AFK? (opsional)"));

module.exports.execute = async function (interaction) {
  const alasan = interaction.options.getString("alasan") || "Tidak ada alasan";
  afkStore.set(interaction.user.id, { alasan, waktu: Date.now() });

  await interaction.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(0xfee75c)
        .setTitle("😴 Kamu Sekarang AFK")
        .setDescription(`Alasan: **${alasan}**\n\nBot akan beritahu orang yang mention kamu! Ketik apapun di chat untuk kembali.`)
        .setFooter({ text: "AFK • Sampai ketemu lagi!" }),
    ],
  });
};

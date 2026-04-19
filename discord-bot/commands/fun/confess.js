const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { loadConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("confess")
    .setDescription("💌 Kirim confess anonim ke channel confess")
    .addStringOption(o => o.setName("isi").setDescription("Isi confessmu (anonim)").setRequired(true)),

  async execute(interaction) {
    const isi = interaction.options.getString("isi");
    const cfg = loadConfig(interaction.guild.id);

    if (!cfg.confessChannelId)
      return interaction.reply({ content: "❌ Channel confess belum diset! Minta admin jalankan `/setconfess`", ephemeral: true });

    const ch = interaction.guild.channels.cache.get(cfg.confessChannelId);
    if (!ch) return interaction.reply({ content: "❌ Channel confess tidak ditemukan!", ephemeral: true });

    const confessId = `#${Math.floor(Math.random() * 9000) + 1000}`;
    await ch.send({
      embeds: [new EmbedBuilder()
        .setColor(0xff6b9d)
        .setTitle(`💌 Confess Anonim ${confessId}`)
        .setDescription(isi)
        .setFooter({ text: "Identitas pengirim dirahasiakan ✨" })
        .setTimestamp()],
    });

    await interaction.reply({ content: `✅ Confessmu sudah terkirim secara anonim! (${confessId})`, ephemeral: true });
  },
};

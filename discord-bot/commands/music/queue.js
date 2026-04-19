const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("queue")
    .setDescription("📋 Lihat antrian musik"),

  async execute(interaction) {
    return interaction.reply({
      embeds: [{ color: 0xff7f50, title: "📋 Antrian Musik", description: "Antrian kosong saat ini." }],
      ephemeral: true,
    });
  },
};

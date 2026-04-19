const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription("⏹️ Hentikan musik"),

  async execute(interaction) {
    return interaction.reply({
      embeds: [{ color: 0xed4245, title: "⏹️ Stop", description: "Tidak ada musik yang sedang diputar." }],
      ephemeral: true,
    });
  },
};

const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("nowplaying")
    .setDescription("🎵 Lagu yang sedang diputar"),

  async execute(interaction) {
    return interaction.reply({
      embeds: [{ color: 0xff7f50, title: "🎵 Now Playing", description: "Tidak ada musik yang sedang diputar." }],
      ephemeral: true,
    });
  },
};

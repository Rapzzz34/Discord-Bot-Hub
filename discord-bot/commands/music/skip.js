const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("skip")
    .setDescription("⏭️ Skip lagu yang sedang diputar"),

  async execute(interaction) {
    return interaction.reply({
      embeds: [{ color: 0xfee75c, title: "⏭️ Skip", description: "Tidak ada lagu yang sedang diputar." }],
      ephemeral: true,
    });
  },
};

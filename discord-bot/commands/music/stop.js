const { SlashCommandBuilder } = require("discord.js");
const { useQueue } = require("discord-player");
const { successEmbed, errorEmbed } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription("⏹️ Hentikan musik dan kosongkan antrian"),

  async execute(interaction) {
    const queue = useQueue(interaction.guild.id);

    if (!queue) {
      return interaction.reply({ embeds: [errorEmbed("Tidak Ada Musik", "Tidak ada musik yang sedang diputar!")], ephemeral: true });
    }

    queue.delete();
    return interaction.reply({ embeds: [successEmbed("Musik Dihentikan", "✅ Musik dihentikan dan bot keluar dari voice channel!")] });
  },
};

const { SlashCommandBuilder } = require("discord.js");
const { useQueue } = require("discord-player");
const { successEmbed, errorEmbed } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("skip")
    .setDescription("⏭️ Skip lagu yang sedang diputar"),

  async execute(interaction) {
    const queue = useQueue(interaction.guild.id);

    if (!queue || !queue.isPlaying()) {
      return interaction.reply({ embeds: [errorEmbed("Tidak Ada Musik", "Tidak ada musik yang sedang diputar!")], ephemeral: true });
    }

    const currentTrack = queue.currentTrack;
    queue.node.skip();

    return interaction.reply({
      embeds: [successEmbed("Lagu Di-skip!", `**${currentTrack?.title}** berhasil di-skip!\nMemutar lagu berikutnya...`)],
    });
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getQueueInfo } = require("../../utils/musicManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("nowplaying")
    .setDescription("🎵 Lihat lagu yang sedang diputar"),

  async execute(interaction) {
    const queue = getQueueInfo(interaction.guildId);

    if (!queue || !queue.songs.length) {
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xff7f50).setTitle("🎵 Now Playing").setDescription("Tidak ada lagu yang sedang diputar.")],
        ephemeral: true,
      });
    }

    const song = queue.songs[0];
    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("🎵 Sekarang Diputar")
      .setDescription(`**[${song.title}](${song.url})**`)
      .addFields({ name: "⏱️ Durasi", value: song.duration || "?", inline: true });

    if (song.thumbnail) embed.setThumbnail(song.thumbnail);
    return interaction.reply({ embeds: [embed] });
  },
};

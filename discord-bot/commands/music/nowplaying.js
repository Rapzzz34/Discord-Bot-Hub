const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { useQueue } = require("discord-player");
const { errorEmbed, COLORS } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("nowplaying")
    .setDescription("🎵 Lihat lagu yang sedang diputar"),

  async execute(interaction) {
    const queue = useQueue(interaction.guild.id);

    if (!queue || !queue.isPlaying()) {
      return interaction.reply({ embeds: [errorEmbed("Tidak Ada Musik", "Tidak ada musik yang sedang diputar!")], ephemeral: true });
    }

    const track = queue.currentTrack;
    const progress = queue.node.createProgressBar();

    const embed = new EmbedBuilder()
      .setColor(COLORS.music)
      .setTitle("🎵 Sekarang Diputar")
      .setDescription(`**[${track.title}](${track.url})**`)
      .addFields(
        { name: "🎤 Artis", value: track.author || "Unknown", inline: true },
        { name: "⏱️ Durasi", value: track.duration, inline: true },
        { name: "🔊 Volume", value: `${queue.node.volume}%`, inline: true },
        { name: "📊 Progress", value: progress || "N/A" }
      )
      .setThumbnail(track.thumbnail)
      .setFooter({ text: `Diminta oleh ${track.requestedBy?.tag || "Unknown"}` });

    return interaction.reply({ embeds: [embed] });
  },
};

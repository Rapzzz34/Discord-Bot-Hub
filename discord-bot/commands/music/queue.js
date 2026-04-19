const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { useQueue } = require("discord-player");
const { errorEmbed, COLORS } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("queue")
    .setDescription("📋 Tampilkan antrian musik"),

  async execute(interaction) {
    const queue = useQueue(interaction.guild.id);

    if (!queue || !queue.isPlaying()) {
      return interaction.reply({ embeds: [errorEmbed("Antrian Kosong", "Tidak ada musik yang sedang diputar!")], ephemeral: true });
    }

    const current = queue.currentTrack;
    const tracks = queue.tracks.toArray().slice(0, 10);

    const embed = new EmbedBuilder()
      .setColor(COLORS.music)
      .setTitle("📋 Antrian Musik")
      .addFields({
        name: "🎵 Sekarang Diputar",
        value: `**[${current.title}](${current.url})**\nDurasi: \`${current.duration}\``,
      });

    if (tracks.length > 0) {
      embed.addFields({
        name: `📋 Antrian Berikutnya (${queue.tracks.size} lagu)`,
        value: tracks.map((t, i) => `\`${i + 1}.\` **${t.title}** — \`${t.duration}\``).join("\n"),
      });
    } else {
      embed.addFields({ name: "📋 Antrian", value: "Tidak ada lagu berikutnya." });
    }

    embed.setFooter({ text: `Volume: ${queue.node.volume}% | Loop: ${queue.repeatMode === 0 ? "Off" : queue.repeatMode === 1 ? "Lagu" : "Antrian"}` });

    return interaction.reply({ embeds: [embed] });
  },
};

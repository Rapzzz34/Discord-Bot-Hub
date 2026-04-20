const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getQueueInfo } = require("../../utils/musicManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("queue")
    .setDescription("📋 Lihat daftar antrian lagu"),

  async execute(interaction) {
    const queue = getQueueInfo(interaction.guildId);

    if (!queue || queue.songs.length === 0) {
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xff7f50).setTitle("📋 Antrian Musik").setDescription("Antrian kosong. Putar lagu dengan `/play`!")],
        ephemeral: true,
      });
    }

    const nowPlaying = queue.songs[0];
    const upcoming = queue.songs.slice(1, 11);

    const embed = new EmbedBuilder()
      .setColor(0xff7f50)
      .setTitle("📋 Antrian Musik")
      .addFields({
        name: "🎵 Sekarang Diputar",
        value: `**[${nowPlaying.title}](${nowPlaying.url})** (${nowPlaying.duration || "?"})`,
      });

    if (upcoming.length > 0) {
      embed.addFields({
        name: "⏭️ Selanjutnya",
        value: upcoming.map((s, i) => `${i + 1}. **[${s.title}](${s.url})** (${s.duration || "?"})`).join("\n"),
      });
    }

    embed.setFooter({ text: `Total ${queue.songs.length} lagu di antrian` });
    return interaction.reply({ embeds: [embed] });
  },
};

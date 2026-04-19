const { SlashCommandBuilder } = require("discord.js");
const { useMainPlayer } = require("discord-player");
const { errorEmbed, musicEmbed } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("🎵 Putar lagu dari YouTube atau Spotify")
    .addStringOption((opt) =>
      opt.setName("lagu").setDescription("Nama lagu atau URL").setRequired(true)
    ),

  async execute(interaction) {
    await interaction.deferReply();

    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.editReply({ embeds: [errorEmbed("Tidak di Voice Channel", "Kamu harus masuk ke voice channel dulu!")] });
    }

    const query = interaction.options.getString("lagu");
    const player = useMainPlayer();

    try {
      const { track } = await player.play(voiceChannel, query, {
        nodeOptions: {
          metadata: { channel: interaction.channel },
          selfDeaf: true,
          volume: 80,
          leaveOnEmpty: true,
          leaveOnEmptyCooldown: 10000,
          leaveOnEnd: true,
          leaveOnEndCooldown: 10000,
        },
      });

      return interaction.editReply({
        embeds: [
          musicEmbed(
            "Ditambahkan ke Antrian!",
            `**[${track.title}](${track.url})**\nDurasi: \`${track.duration}\` | Channel: \`${track.author}\``,
            track.thumbnail
          ),
        ],
      });
    } catch (err) {
      console.error(err);
      return interaction.editReply({ embeds: [errorEmbed("Gagal Memutar", `Tidak bisa memutar lagu ini.\nError: ${err.message}`)] });
    }
  },
};

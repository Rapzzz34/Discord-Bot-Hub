const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { addSong, getQueueInfo } = require("../../utils/musicManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("🎵 Putar lagu dari YouTube (nama lagu atau link)")
    .addStringOption((opt) =>
      opt.setName("lagu").setDescription("Nama lagu atau URL YouTube").setRequired(true)
    ),

  async execute(interaction) {
    const query = interaction.options.getString("lagu");
    const voiceChannel = interaction.member.voice.channel;

    if (!voiceChannel) {
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setColor(0xed4245)
          .setTitle("❌ Masuk Voice Channel dulu!")
          .setDescription("Kamu harus join voice channel sebelum putar musik!")
        ],
        ephemeral: true,
      });
    }

    await interaction.deferReply();

    const song = await addSong(
      interaction.guildId,
      voiceChannel,
      interaction.channel,
      query
    );

    if (!song) {
      return interaction.editReply({
        embeds: [new EmbedBuilder()
          .setColor(0xed4245)
          .setTitle("❌ Lagu Tidak Ditemukan")
          .setDescription(`Tidak bisa menemukan: **${query}**\nCoba nama lagu yang berbeda.`)
        ],
      });
    }

    const queue = getQueueInfo(interaction.guildId);
    const isQueued = queue && queue.songs.length > 1;

    const embed = new EmbedBuilder()
      .setColor(0x57f287)
      .setTitle(isQueued ? "📋 Ditambahkan ke Antrian" : "🎵 Sekarang Memutar")
      .setDescription(`**[${song.title}](${song.url})**`)
      .addFields({ name: "⏱️ Durasi", value: song.duration || "Tidak diketahui", inline: true })
      .setFooter({ text: `Diminta oleh ${interaction.user.tag}` });

    if (song.thumbnail) embed.setThumbnail(song.thumbnail);

    return interaction.editReply({ embeds: [embed] });
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { addSong, getQueueInfo, skipSong, stopQueue } = require("../../utils/musicManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("musik")
    .setDescription("🎵 Kontrol musik bot")

    .addSubcommand(s => s.setName("play").setDescription("▶️ Putar lagu dari YouTube (nama atau link)")
      .addStringOption(o => o.setName("lagu").setDescription("Nama lagu atau URL YouTube").setRequired(true)))

    .addSubcommand(s => s.setName("queue").setDescription("📋 Lihat antrian lagu"))

    .addSubcommand(s => s.setName("skip").setDescription("⏭️ Skip lagu yang sedang diputar"))

    .addSubcommand(s => s.setName("stop").setDescription("⏹️ Hentikan musik dan keluar voice channel"))

    .addSubcommand(s => s.setName("nowplaying").setDescription("🎵 Lihat lagu yang sedang diputar")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    // ── PLAY ──────────────────────────────────────────────────────
    if (sub === "play") {
      const query = interaction.options.getString("lagu");
      const voiceChannel = interaction.member.voice.channel;
      if (!voiceChannel) return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("❌ Masuk Voice Channel dulu!").setDescription("Kamu harus join voice channel sebelum putar musik!")],
        ephemeral: true,
      });
      await interaction.deferReply();
      const song = await addSong(interaction.guildId, voiceChannel, interaction.channel, query);
      if (!song) return interaction.editReply({
        embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("❌ Lagu Tidak Ditemukan").setDescription(`Tidak bisa menemukan: **${query}**\nCoba nama lagu yang berbeda.`)],
      });
      const queue    = getQueueInfo(interaction.guildId);
      const isQueued = queue && queue.songs.length > 1;
      const embed    = new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle(isQueued ? "📋 Ditambahkan ke Antrian" : "🎵 Sekarang Memutar")
        .setDescription(`**[${song.title}](${song.url})**`)
        .addFields({ name: "⏱️ Durasi", value: song.duration || "Tidak diketahui", inline: true })
        .setFooter({ text: `Diminta oleh ${interaction.user.tag}` });
      if (song.thumbnail) embed.setThumbnail(song.thumbnail);
      return interaction.editReply({ embeds: [embed] });
    }

    // ── QUEUE ─────────────────────────────────────────────────────
    if (sub === "queue") {
      const queue = getQueueInfo(interaction.guildId);
      if (!queue || queue.songs.length === 0) return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xff7f50).setTitle("📋 Antrian Musik").setDescription("Antrian kosong. Putar lagu dengan `/musik play`!")],
        ephemeral: true,
      });
      const nowPlaying = queue.songs[0];
      const upcoming   = queue.songs.slice(1, 11);
      const embed = new EmbedBuilder().setColor(0xff7f50).setTitle("📋 Antrian Musik")
        .addFields({ name: "🎵 Sekarang Diputar", value: `**[${nowPlaying.title}](${nowPlaying.url})** (${nowPlaying.duration || "?"})` });
      if (upcoming.length > 0) embed.addFields({
        name: "⏭️ Selanjutnya",
        value: upcoming.map((s, i) => `${i + 1}. **[${s.title}](${s.url})** (${s.duration || "?"})`).join("\n"),
      });
      embed.setFooter({ text: `Total ${queue.songs.length} lagu di antrian` });
      return interaction.reply({ embeds: [embed] });
    }

    // ── SKIP ──────────────────────────────────────────────────────
    if (sub === "skip") {
      if (!interaction.member.voice.channel) return interaction.reply({ content: "❌ Masuk voice channel dulu!", ephemeral: true });
      const skipped = skipSong(interaction.guildId);
      if (!skipped) return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("⏭️ Skip").setDescription("Tidak ada lagu yang diputar saat ini.")],
        ephemeral: true,
      });
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("⏭️ Di-skip!").setDescription("Lagu di-skip. Memutar lagu berikutnya...")] });
    }

    // ── STOP ──────────────────────────────────────────────────────
    if (sub === "stop") {
      if (!interaction.member.voice.channel) return interaction.reply({ content: "❌ Masuk voice channel dulu!", ephemeral: true });
      const stopped = stopQueue(interaction.guildId);
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(stopped ? 0xed4245 : 0xfee75c).setTitle("⏹️ Musik Dihentikan")
        .setDescription(stopped ? "Bot keluar dari voice channel. Sampai jumpa! 👋" : "Tidak ada musik yang sedang diputar.")] });
    }

    // ── NOWPLAYING ────────────────────────────────────────────────
    if (sub === "nowplaying") {
      const queue = getQueueInfo(interaction.guildId);
      if (!queue || !queue.songs.length) return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xff7f50).setTitle("🎵 Now Playing").setDescription("Tidak ada lagu yang sedang diputar.")],
        ephemeral: true,
      });
      const song  = queue.songs[0];
      const embed = new EmbedBuilder().setColor(0x5865f2).setTitle("🎵 Sekarang Diputar")
        .setDescription(`**[${song.title}](${song.url})**`)
        .addFields({ name: "⏱️ Durasi", value: song.duration || "?", inline: true });
      if (song.thumbnail) embed.setThumbnail(song.thumbnail);
      return interaction.reply({ embeds: [embed] });
    }
  },
};

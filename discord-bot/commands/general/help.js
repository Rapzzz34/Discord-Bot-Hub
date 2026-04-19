const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { COLORS } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("📖 Tampilkan semua perintah bot"),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(COLORS.primary)
      .setTitle("📖 Daftar Perintah Bot")
      .setDescription("Berikut semua perintah yang tersedia!")
      .addFields(
        {
          name: "🎵 Musik",
          value: [
            "`/play [lagu]` — Putar lagu dari YouTube/Spotify",
            "`/skip` — Skip lagu sekarang",
            "`/stop` — Hentikan musik",
            "`/queue` — Lihat antrian lagu",
            "`/nowplaying` — Info lagu yang diputar",
          ].join("\n"),
        },
        {
          name: "🛡️ Moderasi",
          value: [
            "`/ban [user] [alasan]` — Ban member",
            "`/kick [user] [alasan]` — Kick member",
            "`/mute [user] [durasi] [alasan]` — Mute member",
            "`/warn [user] [alasan]` — Beri peringatan",
            "`/clear [jumlah]` — Hapus pesan",
          ].join("\n"),
        },
        {
          name: "ℹ️ Umum",
          value: [
            "`/help` — Tampilkan perintah ini",
            "`/ping` — Cek latensi bot",
            "`/serverinfo` — Info server",
            "`/userinfo [user]` — Info member",
          ].join("\n"),
        }
      )
      .setFooter({ text: `${interaction.guild.name} • Bot by Replit Template` })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};

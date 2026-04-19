const { SlashCommandBuilder } = require("discord.js");
const { infoEmbed } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("🎵 Putar lagu (ketik nama atau link YouTube)")
    .addStringOption((opt) =>
      opt.setName("lagu").setDescription("Nama lagu atau URL YouTube").setRequired(true)
    ),

  async execute(interaction) {
    const lagu = interaction.options.getString("lagu");
    const voiceChannel = interaction.member.voice.channel;

    if (!voiceChannel) {
      return interaction.reply({
        embeds: [{ color: 0xed4245, title: "❌ Masuk Voice Channel dulu!", description: "Kamu harus join voice channel sebelum putar musik!" }],
        ephemeral: true,
      });
    }

    return interaction.reply({
      embeds: [
        {
          color: 0xff7f50,
          title: "🎵 Memuat Lagu...",
          description: `Mencari: **${lagu}**\n\nℹ️ Fitur musik membutuhkan Lavalink server.\nUntuk setup lengkap, lihat README.md`,
          footer: { text: `Diminta oleh ${interaction.user.tag}` },
        },
      ],
    });
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { stopQueue } = require("../../utils/musicManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription("⏹️ Hentikan musik dan keluar dari voice channel"),

  async execute(interaction) {
    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: "❌ Masuk voice channel dulu!", ephemeral: true });
    }

    const stopped = stopQueue(interaction.guildId);
    return interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(stopped ? 0xed4245 : 0xfee75c)
        .setTitle("⏹️ Musik Dihentikan")
        .setDescription(stopped ? "Bot keluar dari voice channel. Sampai jumpa! 👋" : "Tidak ada musik yang sedang diputar.")
      ],
    });
  },
};

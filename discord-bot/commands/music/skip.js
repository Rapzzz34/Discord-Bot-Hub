const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { skipSong, getQueueInfo } = require("../../utils/musicManager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("skip")
    .setDescription("⏭️ Skip lagu yang sedang diputar"),

  async execute(interaction) {
    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: "❌ Masuk voice channel dulu!", ephemeral: true });
    }

    const skipped = skipSong(interaction.guildId);
    if (!skipped) {
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("⏭️ Skip").setDescription("Tidak ada lagu yang diputar saat ini.")],
        ephemeral: true,
      });
    }

    return interaction.reply({
      embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("⏭️ Di-skip!").setDescription("Lagu di-skip. Memutar lagu berikutnya...")],
    });
  },
};

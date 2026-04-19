const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require("discord.js");
const { saveConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("setgame")
    .setDescription("⚙️ Atur channel khusus untuk perintah game")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((opt) =>
      opt
        .setName("channel")
        .setDescription("Pilih channel yang jadi tempat game")
        .setRequired(true)
    ),

  async execute(interaction) {
    const channel = interaction.options.getChannel("channel");
    saveConfig(interaction.guildId, { gameChannelId: channel.id });

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x57f287)
          .setTitle("🎮 Channel Game Diatur!")
          .setDescription(
            `Semua perintah game sekarang hanya bisa digunakan di ${channel}!\n\n` +
            `Perintah yang terkena: \`/werewolf\` \`/coinflip\` \`/dadu\` \`/dare\``
          )
          .setFooter({ text: `Diatur oleh ${interaction.user.tag}` }),
      ],
    });
  },
};

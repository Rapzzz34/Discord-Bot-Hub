const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { successEmbed, errorEmbed } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("clear")
    .setDescription("🗑️ Hapus sejumlah pesan di channel")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((opt) => opt.setName("jumlah").setDescription("Jumlah pesan yang dihapus (1-100)").setRequired(true).setMinValue(1).setMaxValue(100))
    .addUserOption((opt) => opt.setName("user").setDescription("Hapus pesan dari user tertentu saja").setRequired(false)),

  async execute(interaction) {
    const amount = interaction.options.getInteger("jumlah");
    const targetUser = interaction.options.getUser("user");

    await interaction.deferReply({ ephemeral: true });

    try {
      let messages = await interaction.channel.messages.fetch({ limit: 100 });

      if (targetUser) {
        messages = messages.filter((m) => m.author.id === targetUser.id).first(amount);
      } else {
        messages = messages.first(amount);
      }

      const deleted = await interaction.channel.bulkDelete(messages, true);
      return interaction.editReply({ embeds: [successEmbed("Pesan Dihapus!", `✅ Berhasil menghapus **${deleted.size}** pesan${targetUser ? ` dari **${targetUser.tag}**` : ""}!`)] });
    } catch (err) {
      return interaction.editReply({ embeds: [errorEmbed("Gagal Hapus", `${err.message}\n(Pesan lebih dari 14 hari tidak bisa di-bulk delete)`)] });
    }
  },
};

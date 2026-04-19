const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { successEmbed, errorEmbed } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("🔨 Ban seorang member dari server")
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((opt) => opt.setName("user").setDescription("User yang akan di-ban").setRequired(true))
    .addStringOption((opt) => opt.setName("alasan").setDescription("Alasan ban").setRequired(false))
    .addIntegerOption((opt) => opt.setName("hapus_pesan").setDescription("Hapus pesan berapa hari terakhir (0-7)").setMinValue(0).setMaxValue(7)),

  async execute(interaction) {
    const target = interaction.options.getMember("user");
    const reason = interaction.options.getString("alasan") || "Tidak ada alasan";
    const days = interaction.options.getInteger("hapus_pesan") || 0;

    if (!target) return interaction.reply({ embeds: [errorEmbed("User Tidak Ditemukan", "User tersebut tidak ada di server!")], ephemeral: true });
    if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Kamu tidak bisa ban dirimu sendiri!")], ephemeral: true });
    if (!target.bannable) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Bot tidak bisa ban user ini! Cek hierarki role.")], ephemeral: true });

    try {
      await target.send({ embeds: [errorEmbed(`Kamu Di-ban dari ${interaction.guild.name}`, `**Alasan:** ${reason}\n**Oleh:** ${interaction.user.tag}`)] }).catch(() => {});
      await target.ban({ reason, deleteMessageDays: days });
      return interaction.reply({ embeds: [successEmbed("Member Di-ban!", `**${target.user.tag}** berhasil di-ban!\n**Alasan:** ${reason}\n**Oleh:** ${interaction.user.tag}`)] });
    } catch (err) {
      return interaction.reply({ embeds: [errorEmbed("Gagal Ban", err.message)], ephemeral: true });
    }
  },
};

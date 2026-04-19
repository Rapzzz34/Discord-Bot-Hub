const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { successEmbed, errorEmbed } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kick")
    .setDescription("👢 Kick seorang member dari server")
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption((opt) => opt.setName("user").setDescription("User yang akan di-kick").setRequired(true))
    .addStringOption((opt) => opt.setName("alasan").setDescription("Alasan kick").setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getMember("user");
    const reason = interaction.options.getString("alasan") || "Tidak ada alasan";

    if (!target) return interaction.reply({ embeds: [errorEmbed("User Tidak Ditemukan", "User tersebut tidak ada di server!")], ephemeral: true });
    if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Kamu tidak bisa kick dirimu sendiri!")], ephemeral: true });
    if (!target.kickable) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Bot tidak bisa kick user ini!")], ephemeral: true });

    try {
      await target.send({ embeds: [errorEmbed(`Kamu Di-kick dari ${interaction.guild.name}`, `**Alasan:** ${reason}\n**Oleh:** ${interaction.user.tag}`)] }).catch(() => {});
      await target.kick(reason);
      return interaction.reply({ embeds: [successEmbed("Member Di-kick!", `**${target.user.tag}** berhasil di-kick!\n**Alasan:** ${reason}`)] });
    } catch (err) {
      return interaction.reply({ embeds: [errorEmbed("Gagal Kick", err.message)], ephemeral: true });
    }
  },
};

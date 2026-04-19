const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { successEmbed, errorEmbed, warnEmbed } = require("../../utils/embed");
const ms = require("ms");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("mute")
    .setDescription("🔇 Mute seorang member (timeout)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((opt) => opt.setName("user").setDescription("User yang akan di-mute").setRequired(true))
    .addStringOption((opt) => opt.setName("durasi").setDescription("Durasi mute (contoh: 10m, 1h, 1d)").setRequired(true))
    .addStringOption((opt) => opt.setName("alasan").setDescription("Alasan mute").setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getMember("user");
    const durasi = interaction.options.getString("durasi");
    const reason = interaction.options.getString("alasan") || "Tidak ada alasan";
    const duration = ms(durasi);

    if (!target) return interaction.reply({ embeds: [errorEmbed("User Tidak Ditemukan", "User tersebut tidak ada di server!")], ephemeral: true });
    if (!duration || duration > ms("28d")) return interaction.reply({ embeds: [errorEmbed("Durasi Tidak Valid", "Format: `10m`, `1h`, `1d`. Maksimal 28 hari!")], ephemeral: true });
    if (!target.moderatable) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Bot tidak bisa mute user ini!")], ephemeral: true });

    try {
      await target.timeout(duration, reason);
      return interaction.reply({
        embeds: [warnEmbed("Member Di-mute!", `**${target.user.tag}** di-mute selama **${durasi}**!\n**Alasan:** ${reason}\n**Oleh:** ${interaction.user.tag}`)],
      });
    } catch (err) {
      return interaction.reply({ embeds: [errorEmbed("Gagal Mute", err.message)], ephemeral: true });
    }
  },
};

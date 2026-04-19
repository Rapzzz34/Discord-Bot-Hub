const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { warnEmbed, errorEmbed } = require("../../utils/embed");

// Simpan warnings di memori (untuk produksi, gunakan database)
const warnings = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("warn")
    .setDescription("⚠️ Beri peringatan ke seorang member")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((opt) => opt.setName("user").setDescription("User yang akan diberi warning").setRequired(true))
    .addStringOption((opt) => opt.setName("alasan").setDescription("Alasan warning").setRequired(true)),

  async execute(interaction) {
    const target = interaction.options.getMember("user");
    const reason = interaction.options.getString("alasan");

    if (!target) return interaction.reply({ embeds: [errorEmbed("User Tidak Ditemukan", "User tersebut tidak ada di server!")], ephemeral: true });
    if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed("Tidak Bisa", "Kamu tidak bisa warn dirimu sendiri!")], ephemeral: true });

    const key = `${interaction.guild.id}-${target.id}`;
    const userWarnings = warnings.get(key) || [];
    userWarnings.push({ reason, by: interaction.user.tag, at: new Date().toISOString() });
    warnings.set(key, userWarnings);

    try {
      await target.send({ embeds: [warnEmbed(`⚠️ Peringatan dari ${interaction.guild.name}`, `**Alasan:** ${reason}\n**Oleh:** ${interaction.user.tag}\n**Total Warning:** ${userWarnings.length}`)] }).catch(() => {});
    } catch {}

    return interaction.reply({
      embeds: [warnEmbed("Warning Diberikan!", `**${target.user.tag}** mendapat peringatan!\n**Alasan:** ${reason}\n**Total Warning:** ${userWarnings.length}/3`)],
    });
  },
};

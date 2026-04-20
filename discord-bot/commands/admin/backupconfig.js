const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder, PermissionFlagsBits } = require("discord.js");
const { loadConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("backupconfig")
    .setDescription("💾 Export semua pengaturan bot server ini ke file JSON")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator))
      return interaction.reply({ content:"❌ Butuh permission Administrator!", ephemeral:true });

    const cfg    = loadConfig(interaction.guild.id);
    const backup = {
      server: { id:interaction.guild.id, name:interaction.guild.name, tanggal:new Date().toISOString() },
      config: cfg,
      _info:  "Backup config Rapp Bot — bisa dipakai untuk restore manual",
    };
    const json   = JSON.stringify(backup, null, 2);
    const buf    = Buffer.from(json, "utf8");
    const attach = new AttachmentBuilder(buf, { name:`rapp_backup_${interaction.guild.id}_${Date.now()}.json` });

    await interaction.reply({ content:"✅ Backup config berhasil! Simpan file ini dengan aman.", files:[attach], ephemeral:true });
  },
};

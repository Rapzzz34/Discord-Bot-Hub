const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("antiinvite")
    .setDescription("🔗 Aktifkan/nonaktifkan filter link invite Discord lain")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption(o => o.setName("status").setDescription("Aktifkan atau nonaktifkan").setRequired(true)
      .addChoices({ name:"✅ Aktifkan", value:"on" }, { name:"❌ Nonaktifkan", value:"off" })),

  async execute(interaction) {
    const status = interaction.options.getString("status");
    const cfg    = loadConfig(interaction.guild.id);
    cfg.antiInvite = (status === "on");
    saveConfig(interaction.guild.id, cfg);
    await interaction.reply({ embeds:[new EmbedBuilder()
      .setColor(status==="on" ? 0x57f287 : 0xed4245)
      .setDescription(status==="on"
        ? "🔗✅ Anti-invite **diaktifkan!**\nSetiap link invite Discord lain akan otomatis dihapus!"
        : "🔗❌ Anti-invite **dinonaktifkan.**")], ephemeral:true });
  },
};

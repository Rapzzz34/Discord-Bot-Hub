const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("autorole")
    .setDescription("🎭 Set role otomatis untuk member baru yang join")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand(s => s.setName("set").setDescription("Set auto role")
      .addRoleOption(o => o.setName("role").setDescription("Role yang diberikan ke member baru").setRequired(true)))
    .addSubcommand(s => s.setName("hapus").setDescription("Hapus auto role"))
    .addSubcommand(s => s.setName("cek").setDescription("Lihat auto role yang aktif")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const cfg = loadConfig(interaction.guild.id);

    if (sub === "set") {
      const role = interaction.options.getRole("role");
      if (role.managed || role.id === interaction.guild.id)
        return interaction.reply({ content:"❌ Role ini tidak bisa diset sebagai auto role!", ephemeral:true });
      cfg.autoRoleId = role.id;
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287)
        .setDescription(`✅ Auto role diset ke **${role.name}**!\nSetiap member baru yang join akan otomatis dapat role ini.`)], ephemeral:true });
    }

    if (sub === "hapus") {
      cfg.autoRoleId = null;
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ content:"✅ Auto role dinonaktifkan!", ephemeral:true });
    }

    if (sub === "cek") {
      if (!cfg.autoRoleId) return interaction.reply({ content:"❌ Auto role belum diset!", ephemeral:true });
      const role = interaction.guild.roles.cache.get(cfg.autoRoleId);
      return interaction.reply({ content:`✅ Auto role aktif: **${role?.name || "role dihapus"}** (<@&${cfg.autoRoleId}>)`, ephemeral:true });
    }
  },
};

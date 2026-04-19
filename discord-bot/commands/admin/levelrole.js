const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("levelrole")
    .setDescription("🎖️ Atur role otomatis saat member naik level")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand(s=>s.setName("set").setDescription("Set role untuk level tertentu")
      .addIntegerOption(o=>o.setName("level").setDescription("Level yang memicu role").setRequired(true).setMinValue(1))
      .addRoleOption(o=>o.setName("role").setDescription("Role yang diberikan").setRequired(true)))
    .addSubcommand(s=>s.setName("hapus").setDescription("Hapus level role")
      .addIntegerOption(o=>o.setName("level").setDescription("Level yang dihapus").setRequired(true)))
    .addSubcommand(s=>s.setName("list").setDescription("Lihat semua level role yang sudah diset")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const cfg = loadConfig(interaction.guild.id);
    if(!cfg.levelRoles) cfg.levelRoles = {};

    if(sub==="set") {
      const level = interaction.options.getInteger("level");
      const role  = interaction.options.getRole("role");
      cfg.levelRoles[level] = role.id;
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287)
        .setDescription(`✅ Level **${level}** → role **${role.name}** berhasil diset!\nMember yang reach level ${level} otomatis dapat role ini.`)], ephemeral:true });
    }

    if(sub==="hapus") {
      const level = interaction.options.getInteger("level");
      delete cfg.levelRoles[level];
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ content:`✅ Level role untuk level **${level}** dihapus!`, ephemeral:true });
    }

    if(sub==="list") {
      const entries = Object.entries(cfg.levelRoles||{});
      if(!entries.length) return interaction.reply({ content:"❌ Belum ada level role yang diset!", ephemeral:true });
      const desc = entries.sort((a,b)=>parseInt(a[0])-parseInt(b[0]))
        .map(([lvl,rid])=>`Level **${lvl}** → <@&${rid}>`).join("\n");
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🎖️ Level Role").setDescription(desc)] });
    }
  },
};

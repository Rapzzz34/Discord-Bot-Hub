const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("logchannel")
    .setDescription("📋 Set channel untuk log aktivitas server (join/leave/ban/edit)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption(o=>o.setName("channel").setDescription("Channel log (kosongkan untuk nonaktifkan)"))
    .addBooleanOption(o=>o.setName("pesan_edit").setDescription("Log edit pesan? (default: true)"))
    .addBooleanOption(o=>o.setName("pesan_hapus").setDescription("Log hapus pesan? (default: true)")),

  async execute(interaction) {
    const ch  = interaction.options.getChannel("channel");
    const cfg = loadConfig(interaction.guild.id);

    if(!ch) {
      cfg.logChannelId = null;
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ content:"✅ Log channel dinonaktifkan.", ephemeral:true });
    }

    cfg.logChannelId   = ch.id;
    cfg.logMsgEdit     = interaction.options.getBoolean("pesan_edit") ?? true;
    cfg.logMsgDelete   = interaction.options.getBoolean("pesan_hapus") ?? true;
    saveConfig(interaction.guild.id, cfg);

    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287)
      .setTitle("📋 Log Channel Diset!")
      .setDescription(`Channel: ${ch}\n✅ Log join/leave/ban: aktif\n${cfg.logMsgEdit?"✅":"❌"} Log edit pesan: ${cfg.logMsgEdit?"aktif":"nonaktif"}\n${cfg.logMsgDelete?"✅":"❌"} Log hapus pesan: ${cfg.logMsgDelete?"aktif":"nonaktif"}`)
      .setFooter({text:"Semua aktivitas penting akan dicatat di sana."})], ephemeral:true });
  },
};

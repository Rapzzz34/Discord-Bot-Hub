const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");

const cooldowns = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("gosip")
    .setDescription("🤫 Kirim gosip anonim ke channel gosip server!")
    .addSubcommand(s=>s.setName("kirim").setDescription("Kirim gosip anonim")
      .addStringOption(o=>o.setName("pesan").setDescription("Isi gosipnya (anonim)").setRequired(true)))
    .addSubcommand(s=>s.setName("setchannel").setDescription("Set channel gosip (admin)")
      .addChannelOption(o=>o.setName("channel").setDescription("Channel untuk gosip").setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const cfg = loadConfig(interaction.guild.id);

    if (sub === "setchannel") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content:"❌ Butuh permission Manage Guild!", ephemeral:true });
      const ch = interaction.options.getChannel("channel");
      cfg.gosipChannelId = ch.id;
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ content:`✅ Channel gosip diset ke ${ch}!`, ephemeral:true });
    }

    if (sub === "kirim") {
      if (!cfg.gosipChannelId) return interaction.reply({ content:"❌ Channel gosip belum diset! Minta admin pakai `/gosip setchannel`", ephemeral:true });
      const cd = cooldowns.get(interaction.user.id)||0;
      if (Date.now()-cd < 5*60*1000) return interaction.reply({ content:"❌ Tunggu 5 menit sebelum gosip lagi!", ephemeral:true });
      const pesan = interaction.options.getString("pesan").slice(0,500);
      const ch = interaction.guild.channels.cache.get(cfg.gosipChannelId);
      if (!ch) return interaction.reply({ content:"❌ Channel gosip tidak ditemukan!", ephemeral:true });
      cooldowns.set(interaction.user.id,Date.now());
      await ch.send({ embeds:[new EmbedBuilder().setColor(0x2f3136).setTitle("🤫 Gosip Anonim!")
        .setDescription(`*"${pesan}"*\n\n— _Seseorang yang tidak mau disebutkan namanya_`)
        .setFooter({ text:"Gosip anonim — bukan tanggung jawab admin server" }).setTimestamp()] });
      return interaction.reply({ content:"✅ Gosip dikirim secara anonim! 🤫", ephemeral:true });
    }
  },
};

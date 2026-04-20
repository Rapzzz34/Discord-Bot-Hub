const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/water.json");

function load() { try { return JSON.parse(fs.readFileSync(DATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(DATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("minum")
    .setDescription("💧 Pengingat minum air otomatis tiap beberapa jam!")
    .addSubcommand(s=>s.setName("setup").setDescription("Aktifkan pengingat minum air (admin)")
      .addChannelOption(o=>o.setName("channel").setDescription("Channel untuk pengingat").setRequired(true))
      .addIntegerOption(o=>o.setName("interval").setDescription("Interval jam (1-6)").setMinValue(1).setMaxValue(6)))
    .addSubcommand(s=>s.setName("matikan").setDescription("Matikan pengingat minum air")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
      return interaction.reply({ content:"❌ Butuh permission Manage Guild!", ephemeral:true });
    const data = load();
    const gid  = interaction.guild.id;

    if (sub === "setup") {
      const ch  = interaction.options.getChannel("channel");
      const jam = interaction.options.getInteger("interval") || 2;
      data[gid] = { channelId:ch.id, intervalJam:jam, aktif:true };
      save(data);
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2)
        .setDescription(`💧 Pengingat minum air diaktifkan!\n📺 Channel: ${ch}\n⏰ Setiap **${jam} jam** sekali`)] });
    }

    if (sub === "matikan") {
      if (data[gid]) { data[gid].aktif = false; save(data); }
      return interaction.reply({ content:"✅ Pengingat minum air dimatikan!", ephemeral:true });
    }
  },
};

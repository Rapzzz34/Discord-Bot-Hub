const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require("discord.js");
const { warnEmbed, errorEmbed } = require("../../utils/embed");
const fs   = require("fs");
const path = require("path");
const WDATA = path.join(__dirname, "../../data/warnings.json");

function loadW() { try { return JSON.parse(fs.readFileSync(WDATA,"utf8")); } catch { return {}; } }
function saveW(d) { fs.writeFileSync(WDATA, JSON.stringify(d,null,2)); }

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

    const data  = loadW();
    const key   = `${interaction.guild.id}_${target.id}`;
    if (!data[key]) data[key] = [];
    data[key].push({ reason, by: interaction.user.tag, at: new Date().toISOString() });
    const total = data[key].length;
    saveW(data);

    await target.send({ embeds: [warnEmbed(`⚠️ Peringatan dari ${interaction.guild.name}`,
      `**Alasan:** ${reason}\n**Total Warning kamu:** ${total}\n\n> Harap patuhi peraturan server ya!`)] }).catch(() => {});

    let aksi = "";
    try {
      if (total >= 5) {
        await target.kick(`Auto-kick: ${total} warnings`);
        aksi = "\n🚫 **Auto-KICK** (5 warnings)!";
      } else if (total >= 3) {
        await target.timeout(10 * 60 * 1000, `Auto-timeout: ${total} warnings`);
        aksi = "\n⏰ **Auto-TIMEOUT 10 menit** (3 warnings)!";
      }
    } catch (e) {
      aksi = "\n⚠️ Gagal eksekusi aksi otomatis (cek permission bot)";
    }

    return interaction.reply({
      embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("⚠️ Warning Diberikan!")
        .setDescription(`**${target.user.tag}** mendapat peringatan!\n**Alasan:** ${reason}\n**Total Warning:** ${total}${aksi}`)
        .setFooter({ text: "Warn 3 = Timeout 10 menit | Warn 5 = Auto Kick" })],
    });
  },
};

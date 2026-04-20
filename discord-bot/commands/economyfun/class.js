const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");

const CLASSES = {
  warrior:  { emoji:"⚔️",  nama:"Warrior",  desc:"Jago kerja! Bonus koin dari /kerja +30%",            bonus:"💼 Kerja +30% koin" },
  mage:     { emoji:"🧙",  nama:"Mage",     desc:"Master ilmu! XP dari chat x1.5",                     bonus:"⭐ XP Chat x1.5" },
  archer:   { emoji:"🏹",  nama:"Archer",   desc:"Licin bak belut! /rampok success +20%, curian +15%", bonus:"🔫 Rampok lebih jago" },
  merchant: { emoji:"💼",  nama:"Merchant", desc:"Sultan sejati! /daily +150 koin bonus",               bonus:"💰 Daily +150 koin" },
  healer:   { emoji:"💊",  nama:"Healer",   desc:"Penyembuh server! Bisa kasih 50 koin ke orang/hari", bonus:"🎁 Bisa transfer 50 koin gratis" },
};
module.exports.CLASSES = CLASSES;

module.exports = {
  CLASSES,
  data: new SlashCommandBuilder()
    .setName("class")
    .setDescription("⚔️ Pilih atau lihat class RPG-mu! Mempengaruhi bonus koin & XP")
    .addSubcommand(s => s.setName("pilih").setDescription("Pilih class kamu")
      .addStringOption(o => o.setName("class").setDescription("Pilih class").setRequired(true)
        .addChoices(...Object.entries(CLASSES).map(([k,v]) => ({ name:`${v.emoji} ${v.nama}`, value:k })))))
    .addSubcommand(s => s.setName("info").setDescription("Lihat semua class dan bonus-nya"))
    .addSubcommand(s => s.setName("cek").setDescription("Lihat class kamu sekarang")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    let data = {}; try { data = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
    const uid = interaction.user.id;
    if (!data[uid]) data[uid] = { coins:0 };

    if (sub === "info") {
      const desc = Object.entries(CLASSES).map(([k,v]) => `${v.emoji} **${v.nama}**\n> ${v.desc}\n> Bonus: ${v.bonus}`).join("\n\n");
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x5865f2).setTitle("⚔️ Semua Class")
        .setDescription(desc).setFooter({ text:"Gunakan /class pilih <class> untuk memilih. Bisa ganti kapan saja!" })] });
    }

    if (sub === "cek") {
      const cls = data[uid].class;
      if (!cls) return interaction.reply({ content: "❌ Kamu belum pilih class! Pakai `/class pilih`", ephemeral: true });
      const c = CLASSES[cls];
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x5865f2).setTitle(`${c.emoji} Class Kamu: ${c.nama}`)
        .setDescription(`${c.desc}\n\n**Bonus aktif:** ${c.bonus}`)] });
    }

    if (sub === "pilih") {
      const cls = interaction.options.getString("class");
      data[uid].class = cls;
      fs.writeFileSync(DATA, JSON.stringify(data,null,2));
      const c = CLASSES[cls];
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle(`${c.emoji} Class Dipilih: ${c.nama}!`)
        .setDescription(`${c.desc}\n\n**Bonus aktif:** ${c.bonus}\n\nBonus langsung aktif sekarang!`)] });
    }
  },
};

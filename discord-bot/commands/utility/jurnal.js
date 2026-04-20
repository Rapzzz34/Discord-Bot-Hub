const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/journals.json");

function load() { try { return JSON.parse(fs.readFileSync(DATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(DATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("jurnal")
    .setDescription("📒 Tulis jurnal harian pribadimu! Hanya kamu yang bisa lihat")
    .addSubcommand(s=>s.setName("tulis").setDescription("Tulis catatan hari ini")
      .addStringOption(o=>o.setName("isi").setDescription("Isi jurnalmu").setRequired(true)))
    .addSubcommand(s=>s.setName("baca").setDescription("Baca jurnal harianmu")
      .addIntegerOption(o=>o.setName("hari").setDescription("Berapa hari lalu? (0=hari ini, 1=kemarin)").setMinValue(0).setMaxValue(30)))
    .addSubcommand(s=>s.setName("list").setDescription("Lihat daftar tanggal jurnal yang sudah ditulis")),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const uid  = interaction.user.id;
    const data = load();
    if (!data[uid]) data[uid] = {};

    if (sub === "tulis") {
      const isi   = interaction.options.getString("isi").slice(0,1000);
      const today = new Date().toLocaleDateString("id-ID");
      if (!data[uid][today]) data[uid][today] = [];
      data[uid][today].push({ waktu:new Date().toLocaleTimeString("id-ID"), isi });
      save(data);
      return interaction.reply({ content:`✅ Jurnal tersimpan! (${today})`, ephemeral:true });
    }

    if (sub === "baca") {
      const hariLalu = interaction.options.getInteger("hari") || 0;
      const d = new Date(); d.setDate(d.getDate()-hariLalu);
      const tgl = d.toLocaleDateString("id-ID");
      const entries = data[uid][tgl];
      if (!entries||!entries.length) return interaction.reply({ content:`❌ Tidak ada jurnal untuk ${tgl}`, ephemeral:true });
      const desc = entries.map(e=>`**${e.waktu}**\n${e.isi}`).join("\n\n---\n\n");
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0xff6b9d).setTitle(`📒 Jurnalmu — ${tgl}`)
        .setDescription(desc.slice(0,4000))], ephemeral:true });
    }

    if (sub === "list") {
      const tgls = Object.keys(data[uid]).sort().reverse().slice(0,15);
      if (!tgls.length) return interaction.reply({ content:"❌ Kamu belum punya jurnal! Tulis dengan `/jurnal tulis`", ephemeral:true });
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0xff6b9d).setTitle("📒 Daftar Jurnalmu")
        .setDescription(tgls.map((t,i)=>`${i+1}. ${t} — ${data[uid][t].length} entri`).join("\n"))
        .setFooter({ text:"Baca dengan /jurnal baca hari:<angka>" })], ephemeral:true });
    }
  },
};

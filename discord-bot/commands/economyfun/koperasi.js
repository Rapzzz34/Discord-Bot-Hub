const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const KDATA = path.join(__dirname,"../../data/koperasi.json");
const EDATA = path.join(__dirname,"../../data/economy.json");
const BUNGA_BASE = 0.05; // 5% per hari base
const BUNGA_BONUS = 0.01; // +1% per member koperasi (max +5%)

function load() { try { return JSON.parse(fs.readFileSync(KDATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(KDATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("koperasi")
    .setDescription("🏦 Tabung koin di koperasi bersama! Bunga lebih tinggi kalau member banyak")
    .addSubcommand(s=>s.setName("setor").setDescription("Setor koin ke koperasi")
      .addIntegerOption(o=>o.setName("jumlah").setDescription("Jumlah koin disetor").setRequired(true).setMinValue(100)))
    .addSubcommand(s=>s.setName("tarik").setDescription("Tarik koin + bunga dari koperasi"))
    .addSubcommand(s=>s.setName("info").setDescription("Lihat info koperasi server ini")),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const uid  = interaction.user.id;
    const gid  = interaction.guild.id;
    const data = load();
    if (!data[gid]) data[gid] = { anggota:{}, totalTabungan:0 };
    let econ={}; try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    if(!econ[uid])econ[uid]={coins:0};

    const jumlahAnggota = Object.keys(data[gid].anggota).length;
    const bungaRate = Math.min(BUNGA_BASE + jumlahAnggota*BUNGA_BONUS, 0.10); // max 10%

    if (sub === "setor") {
      if (data[gid].anggota[uid]) return interaction.reply({ content:`❌ Kamu sudah punya tabungan! Tarik dulu dengan \`/koperasi tarik\``, ephemeral:true });
      const jumlah = interaction.options.getInteger("jumlah");
      if ((econ[uid].coins||0)<jumlah) return interaction.reply({ content:`❌ Koin kurang! Punya ${econ[uid].coins||0}, butuh ${jumlah}`, ephemeral:true });
      econ[uid].coins -= jumlah;
      data[gid].anggota[uid] = { tabungan:jumlah, setor:Date.now() };
      data[gid].totalTabungan = (data[gid].totalTabungan||0) + jumlah;
      save(data); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🏦 Tabungan Koperasi!")
        .setDescription(`Kamu setor **${jumlah} koin** ke koperasi!\n\n💰 Bunga saat ini: **${(bungaRate*100).toFixed(0)}%/hari** (${jumlahAnggota+1} anggota)\n\nTarik kapanpun + bunga berjalan!`)] });
    }

    if (sub === "tarik") {
      if (!data[gid].anggota[uid]) return interaction.reply({ content:"❌ Kamu belum punya tabungan di koperasi!", ephemeral:true });
      const { tabungan, setor } = data[gid].anggota[uid];
      const hariJalan = Math.floor((Date.now()-setor)/86400000);
      const bunga     = Math.floor(tabungan * bungaRate * Math.max(hariJalan,0));
      const total     = tabungan + bunga;
      econ[uid].coins = (econ[uid].coins||0) + total;
      data[gid].totalTabungan = Math.max(0, (data[gid].totalTabungan||0)-tabungan);
      delete data[gid].anggota[uid];
      save(data); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🏦 Tabungan Ditarik!")
        .setDescription(`Tabungan: **${tabungan} koin**\nBunga (${hariJalan} hari × ${(bungaRate*100).toFixed(0)}%): **+${bunga} koin**\n\n💰 Total cair: **${total} koin**\nSaldo: **${econ[uid].coins.toLocaleString()} koin**`)] });
    }

    if (sub === "info") {
      const jmlAngg = Object.keys(data[gid].anggota).length;
      const totalTab = data[gid].totalTabungan||0;
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🏦 Koperasi Server")
        .addFields(
          { name:"👥 Anggota",        value:`**${jmlAngg} orang**`,                   inline:true },
          { name:"💰 Total Tabungan", value:`**${totalTab.toLocaleString()} koin**`,  inline:true },
          { name:"📈 Bunga/Hari",     value:`**${(bungaRate*100).toFixed(0)}%**`,    inline:true },
        ).setDescription(`Makin banyak anggota, bunga makin tinggi! (base 5%, +1% per anggota, max 10%)\n\nTabung dengan \`/koperasi setor\``)] });
    }
  },
};

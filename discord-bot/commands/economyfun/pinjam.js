const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const LDATA = path.join(__dirname,"../../data/loans.json");
const EDATA = path.join(__dirname,"../../data/economy.json");
const BUNGA = 0.15; // 15% bunga

function load() { try { return JSON.parse(fs.readFileSync(LDATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(LDATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("pinjam")
    .setDescription("🏦 Pinjam koin dari Bank Rapp! Bayar + 15% bunga dalam 3 hari")
    .addSubcommand(s=>s.setName("ambil").setDescription("Pinjam koin")
      .addIntegerOption(o=>o.setName("jumlah").setDescription("Jumlah pinjaman (max 2000 koin)").setRequired(true).setMinValue(100).setMaxValue(2000)))
    .addSubcommand(s=>s.setName("bayar").setDescription("Bayar hutang"))
    .addSubcommand(s=>s.setName("cek").setDescription("Lihat status hutangmu")),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const uid  = interaction.user.id;
    const data = load();
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    if (!econ[uid]) econ[uid] = { coins:0 };

    if (sub === "ambil") {
      if (data[uid]) return interaction.reply({ content:`❌ Kamu masih punya hutang **${data[uid].hutang} koin**! Bayar dulu.`, ephemeral:true });
      const jumlah = interaction.options.getInteger("jumlah");
      const hutang = Math.ceil(jumlah * (1+BUNGA));
      const jatuh  = Date.now() + 3*24*3600*1000;
      data[uid] = { pinjam:jumlah, hutang, jatuh, tanggal:Date.now() };
      econ[uid].coins = (econ[uid].coins||0) + jumlah;
      save(data); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("🏦 Pinjaman Cair!")
        .setDescription(`Kamu meminjam **${jumlah} koin**!\n\n💸 Total yang harus dibayar: **${hutang} koin** (+${Math.round(BUNGA*100)}% bunga)\n⏰ Jatuh tempo: <t:${Math.floor(jatuh/1000)}:R>\n\nBayar dengan \`/pinjam bayar\`!`)
        .setFooter({ text:"Jangan telat bayar ya! 😤" })] });
    }

    if (sub === "cek") {
      if (!data[uid]) return interaction.reply({ content:"✅ Kamu bebas hutang! Yeay 🎉", ephemeral:true });
      const sisa = data[uid].jatuh - Date.now();
      const telat = sisa < 0;
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(telat?0xed4245:0xfee75c).setTitle("🏦 Status Hutang")
        .setDescription(`💸 Hutang: **${data[uid].hutang} koin**\n⏰ Jatuh tempo: <t:${Math.floor(data[uid].jatuh/1000)}:R>${telat?"\n\n⚠️ **TELAT! Bunga bertambah setiap hari!**":""}`)
        .setFooter({ text:"Bayar dengan /pinjam bayar" })] });
    }

    if (sub === "bayar") {
      if (!data[uid]) return interaction.reply({ content:"✅ Kamu tidak punya hutang!", ephemeral:true });
      const telat   = Date.now() > data[uid].jatuh;
      const denda   = telat ? Math.floor(data[uid].hutang*0.1*Math.ceil((Date.now()-data[uid].jatuh)/(24*3600*1000))) : 0;
      const total   = data[uid].hutang + denda;
      if ((econ[uid].coins||0) < total) return interaction.reply({ content:`❌ Koin kurang! Butuh **${total}** (termasuk denda ${denda}), punya **${econ[uid].coins||0}**.`, ephemeral:true });
      econ[uid].coins -= total;
      delete data[uid];
      save(data); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("✅ Hutang Lunas!")
        .setDescription(`Hutang dibayar **${total} koin**${denda?` (termasuk denda **${denda} koin**)`:""}\nSaldo: **${econ[uid].coins.toLocaleString()} koin**\n\nMakasih sudah bayar! 🙏`)] });
    }
  },
};

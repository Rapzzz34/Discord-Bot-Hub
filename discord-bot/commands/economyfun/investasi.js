const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");

// Harga saham "virtual" berdasarkan seed hari ini
function hargaHariIni() {
  const seed = Math.floor(Date.now()/86_400_000);
  const rng  = (seed*9301+49297)%233280/233280;
  return 0.7 + rng*0.8; // 0.7x - 1.5x dari modal
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("investasi")
    .setDescription("📈 Investasi koin! Harga naik-turun tiap hari")
    .addSubcommand(s=>s.setName("beli").setDescription("Beli investasi").addIntegerOption(o=>o.setName("modal").setDescription("Koin yang diinvestasikan").setRequired(true).setMinValue(50)))
    .addSubcommand(s=>s.setName("jual").setDescription("Jual investasi & ambil hasilnya"))
    .addSubcommand(s=>s.setName("cek").setDescription("Cek nilai investasimu sekarang")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
    const uid=interaction.user.id;
    if(!data[uid]) data[uid]={coins:0};

    const harga = hargaHariIni();

    if(sub==="beli") {
      if(data[uid].investasi) return interaction.reply({content:"❌ Kamu sudah punya investasi aktif! `/investasi jual` dulu.",ephemeral:true});
      const modal = interaction.options.getInteger("modal");
      if((data[uid].coins||0)<modal) return interaction.reply({content:`❌ Koin nggak cukup!`,ephemeral:true});
      data[uid].coins-=modal;
      data[uid].investasi={ modal, beli:Date.now(), hargaBeli: harga };
      fs.writeFileSync(DATA,JSON.stringify(data,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("📈 Investasi Dibeli!")
        .setDescription(`Modal: **${modal} koin**\nHarga beli: **${harga.toFixed(2)}x**\nGunakan \`/investasi cek\` untuk pantau, \`/investasi jual\` untuk jual.`)
        .setFooter({text:"Harga berubah setiap hari — jual di saat yang tepat!"})] });
    }

    if(sub==="cek") {
      const inv = data[uid].investasi;
      if(!inv) return interaction.reply({content:"❌ Belum punya investasi! Coba `/investasi beli`",ephemeral:true});
      const nilaiSkrg = Math.floor(inv.modal * harga);
      const delta     = nilaiSkrg - inv.modal;
      fs.writeFileSync(DATA,JSON.stringify(data,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(delta>=0?0x57f287:0xed4245).setTitle("📈 Status Investasi")
        .addFields(
          { name:"💰 Modal awal",    value:`${inv.modal} koin`, inline:true },
          { name:"📊 Nilai sekarang",value:`${nilaiSkrg} koin`, inline:true },
          { name:"📉📈 Selisih",     value:`${delta>=0?"+":""}${delta} koin`, inline:true },
        ).setFooter({text:"Harga update setiap hari!"})] });
    }

    if(sub==="jual") {
      const inv = data[uid].investasi;
      if(!inv) return interaction.reply({content:"❌ Belum punya investasi!",ephemeral:true});
      const hasil = Math.floor(inv.modal * harga);
      const delta  = hasil - inv.modal;
      data[uid].coins=(data[uid].coins||0)+hasil;
      delete data[uid].investasi;
      fs.writeFileSync(DATA,JSON.stringify(data,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(delta>=0?0x57f287:0xed4245).setTitle("📈 Investasi Dijual!")
        .setDescription(`Modal: **${inv.modal}** → Hasil: **${hasil}** koin\n${delta>=0?"📈":"📉"} ${delta>=0?"Untung":"Rugi"} **${Math.abs(delta)} koin**\n\n💰 Total koin: **${data[uid].coins.toLocaleString()}**`)] });
    }
  },
};

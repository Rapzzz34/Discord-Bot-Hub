const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");

const BUNGA = 0.02; // 2% per hari

function applyInterest(u) {
  if(!u.bank) u.bank = 0;
  if(!u.lastInterest) u.lastInterest = Date.now();
  const hariSejak = (Date.now() - u.lastInterest) / 86_400_000;
  if(hariSejak >= 1 && u.bank > 0) {
    const bunga = Math.floor(u.bank * BUNGA * Math.floor(hariSejak));
    u.bank += bunga;
    u.lastInterest = Date.now();
    return bunga;
  }
  return 0;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bank")
    .setDescription("🏦 Bank — simpan koin & dapat bunga 2% per hari!")
    .addSubcommand(s=>s.setName("simpan").setDescription("Simpan koin ke bank").addIntegerOption(o=>o.setName("jumlah").setDescription("Jumlah koin").setRequired(true).setMinValue(1)))
    .addSubcommand(s=>s.setName("tarik").setDescription("Tarik koin dari bank").addIntegerOption(o=>o.setName("jumlah").setDescription("Jumlah koin (0 = semua)").setMinValue(0)))
    .addSubcommand(s=>s.setName("cek").setDescription("Cek saldo bank & bunga")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
    const uid = interaction.user.id;
    if(!data[uid]) data[uid]={coins:0,bank:0,lastInterest:Date.now()};
    if(!data[uid].bank) data[uid].bank=0;
    if(!data[uid].lastInterest) data[uid].lastInterest=Date.now();

    const bunga = applyInterest(data[uid]);

    if(sub==="cek") {
      const hariBerikutnya = 24 - ((Date.now()-data[uid].lastInterest)/3600000);
      fs.writeFileSync(DATA,JSON.stringify(data,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🏦 Bank Kamu")
        .addFields(
          { name:"💰 Koin di tangan", value:`${(data[uid].coins||0).toLocaleString()}`, inline:true },
          { name:"🏦 Saldo bank",     value:`${data[uid].bank.toLocaleString()}`, inline:true },
          { name:"📈 Bunga (2%/hari)", value:`Berikutnya ~${hariBerikutnya.toFixed(1)} jam lagi`, inline:true },
          bunga>0?{ name:"✅ Bunga tadi",  value:`+${bunga} koin ditambahkan!`, inline:false }:{ name:"\u200b",value:"\u200b",inline:false },
        )] });
    }

    if(sub==="simpan") {
      const jml = interaction.options.getInteger("jumlah");
      if((data[uid].coins||0)<jml) return interaction.reply({content:`❌ Koin di tangan cuma **${data[uid].coins||0}**!`,ephemeral:true});
      data[uid].coins=(data[uid].coins||0)-jml;
      data[uid].bank+=jml;
      fs.writeFileSync(DATA,JSON.stringify(data,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287)
        .setDescription(`🏦 **${jml.toLocaleString()} koin** disimpan ke bank!\nSaldo bank: **${data[uid].bank.toLocaleString()}** koin`)] });
    }

    if(sub==="tarik") {
      const jml = interaction.options.getInteger("jumlah")||data[uid].bank;
      if(data[uid].bank<jml) return interaction.reply({content:`❌ Saldo bank cuma **${data[uid].bank}**!`,ephemeral:true});
      data[uid].bank-=jml;
      data[uid].coins=(data[uid].coins||0)+jml;
      fs.writeFileSync(DATA,JSON.stringify(data,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287)
        .setDescription(`💸 **${jml.toLocaleString()} koin** ditarik dari bank!\nKoin di tangan: **${data[uid].coins.toLocaleString()}**`)] });
    }
  },
};

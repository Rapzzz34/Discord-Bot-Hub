const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");
const BUNGA = 0.2; // 20% bunga

module.exports={
  data:new SlashCommandBuilder().setName("gadai").setDescription("🏦 Gadai item untuk pinjam koin darurat (bunga 20%)")
    .addSubcommand(s=>s.setName("pinjam").setDescription("Gadai item untuk dapat koin")
      .addStringOption(o=>o.setName("item").setDescription("Nama item yang digadai").setRequired(true))
      .addIntegerOption(o=>o.setName("nilai").setDescription("Nilai gadai (koin)").setRequired(true).setMinValue(50).setMaxValue(5000)))
    .addSubcommand(s=>s.setName("tebus").setDescription("Tebus item yang digadai"))
    .addSubcommand(s=>s.setName("status").setDescription("Lihat status gadaian")),

  async execute(interaction){
    const sub=interaction.options.getSubcommand();
    const uid=interaction.user.id;
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    if(!econ[uid])econ[uid]={coins:0};

    if(sub==="pinjam"){
      if(econ[uid].gadai) return interaction.reply({content:"❌ Kamu masih punya gadaian! Tebus dulu.",ephemeral:true});
      const item=interaction.options.getString("item");
      const nilai=interaction.options.getInteger("nilai");
      const cicilan=Math.ceil(nilai*(1+BUNGA));
      econ[uid].gadai={item,nilai,cicilan,ts:Date.now()};
      econ[uid].coins=(econ[uid].coins||0)+nilai;
      fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0xf39c12).setTitle("🏦 Gadaian Diterima!")
        .setDescription(`**${item}** digadai seharga **${nilai} koin**\nBunga 20%: +${cicilan-nilai} koin\n\n💰 Pinjaman cair: **+${nilai} koin**\nTebus dengan: **${cicilan} koin** (pakai \`/gadai tebus\`)`)
        .setFooter({text:"Tebus sebelum item dijual ke pasar!"})]});
    }
    if(sub==="tebus"){
      if(!econ[uid].gadai) return interaction.reply({content:"❌ Tidak ada gadaian aktif!",ephemeral:true});
      const g=econ[uid].gadai;
      if((econ[uid].coins||0)<g.cicilan) return interaction.reply({content:`❌ Butuh **${g.cicilan} koin** untuk tebus! Kamu punya ${econ[uid].coins||0}.`,ephemeral:true});
      econ[uid].coins-=g.cicilan;
      delete econ[uid].gadai;
      fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("✅ Item Ditebus!")
        .setDescription(`**${g.item}** berhasil ditebus!\nTotal bayar: **${g.cicilan} koin**\nSaldo: **${econ[uid].coins.toLocaleString()} koin**`)]});
    }
    if(sub==="status"){
      if(!econ[uid].gadai) return interaction.reply({content:"📭 Tidak ada gadaian aktif.",ephemeral:true});
      const g=econ[uid].gadai;
      const hari=Math.floor((Date.now()-g.ts)/86400000);
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("🏦 Status Gadaian")
        .setDescription(`**Item:** ${g.item}\n**Nilai pinjaman:** ${g.nilai} koin\n**Cicilan tebus:** ${g.cicilan} koin\n**Sudah gadai:** ${hari} hari`)]});
    }
  }
};

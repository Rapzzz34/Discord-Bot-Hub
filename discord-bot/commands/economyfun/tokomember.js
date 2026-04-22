const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");
const TDATA = path.join(__dirname,"../../data/tokomember.json");
function loadToko(){try{return JSON.parse(fs.readFileSync(TDATA,"utf8"));}catch{return{listings:[]};}}
function saveToko(d){fs.writeFileSync(TDATA,JSON.stringify(d,null,2));}

module.exports={
  data:new SlashCommandBuilder().setName("tokomember").setDescription("🏪 Pasar member — jual/beli item antar pemain")
    .addSubcommand(s=>s.setName("jual").setDescription("Jual item ke pasar")
      .addStringOption(o=>o.setName("item").setDescription("Nama item").setRequired(true))
      .addIntegerOption(o=>o.setName("harga").setDescription("Harga jual (koin)").setRequired(true).setMinValue(1))
      .addStringOption(o=>o.setName("deskripsi").setDescription("Deskripsi singkat").setRequired(false)))
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat item yang dijual"))
    .addSubcommand(s=>s.setName("beli").setDescription("Beli item dari pasar")
      .addIntegerOption(o=>o.setName("id").setDescription("ID listing").setRequired(true)))
    .addSubcommand(s=>s.setName("cabut").setDescription("Cabut listing kamu")
      .addIntegerOption(o=>o.setName("id").setDescription("ID listing").setRequired(true))),

  async execute(interaction){
    const sub=interaction.options.getSubcommand();
    const uid=interaction.user.id;
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    let toko=loadToko();

    if(sub==="jual"){
      const item=interaction.options.getString("item");
      const harga=interaction.options.getInteger("harga");
      const desc=interaction.options.getString("deskripsi")||"";
      const id=Date.now();
      toko.listings.push({id,sellerId:uid,sellerName:interaction.user.username,item,harga,desc,ts:Date.now()});
      saveToko(toko);
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0x2ecc71).setTitle("🏪 Item Dipasang!")
        .setDescription(`**${item}** → **${harga} koin**\nID Listing: \`${id}\`\nGunakan \`/tokomember beli id:${id}\` untuk beli`)]});
    }
    if(sub==="lihat"){
      const items=toko.listings.slice(-10).reverse();
      if(!items.length) return interaction.reply({content:"📭 Pasar kosong!",ephemeral:true});
      const desc=items.map(l=>`**[${l.id}]** ${l.item} — **${l.harga} koin**\nPenjual: ${l.sellerName}${l.desc?`\n_${l.desc}_`:""}`).join("\n\n");
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0xf39c12).setTitle("🏪 Toko Member — 10 Listing Terbaru").setDescription(desc)]});
    }
    if(sub==="beli"){
      const id=interaction.options.getInteger("id");
      const idx=toko.listings.findIndex(l=>l.id===id);
      if(idx===-1) return interaction.reply({content:"❌ Listing tidak ditemukan!",ephemeral:true});
      const l=toko.listings[idx];
      if(l.sellerId===uid) return interaction.reply({content:"❌ Tidak bisa beli barang sendiri!",ephemeral:true});
      if(!econ[uid])econ[uid]={coins:0};
      if((econ[uid].coins||0)<l.harga) return interaction.reply({content:`❌ Koin tidak cukup! Butuh **${l.harga}**`,ephemeral:true});
      econ[uid].coins-=l.harga;
      if(!econ[l.sellerId])econ[l.sellerId]={coins:0};
      econ[l.sellerId].coins=(econ[l.sellerId].coins||0)+l.harga;
      toko.listings.splice(idx,1);
      saveToko(toko);fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("✅ Berhasil Beli!")
        .setDescription(`Kamu beli **${l.item}** dari ${l.sellerName} seharga **${l.harga} koin**!`)]});
    }
    if(sub==="cabut"){
      const id=interaction.options.getInteger("id");
      const idx=toko.listings.findIndex(l=>l.id===id&&l.sellerId===uid);
      if(idx===-1) return interaction.reply({content:"❌ Listing tidak ditemukan atau bukan punyamu!",ephemeral:true});
      toko.listings.splice(idx,1);saveToko(toko);
      return interaction.reply({content:"✅ Listing berhasil dicabut!",ephemeral:true});
    }
  }
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");
const CD = 30 * 60_000; // 30 menit

const AREAS = [
  { nama:"🏚️ Gang Sempit", cerita:["Nemuin dompet orang!","Ketemu kucing, dikasih coin?","Nemu receh berserakan"]},
  { nama:"🌳 Taman Kota", cerita:["Ada yang jatuh mainan gacha!","Nemu koin di bangku taman","Bantu nenek, dikasih tip"]},
  { nama:"🏬 Mall", cerita:["Dapet voucher diskon!","Ikut kuis berhadiah","Temuin barang lost & found"]},
  { nama:"⛩️ Tempat Tersembunyi", cerita:["Harta karun mini!","Portal ajaib kasih koin","Ketemu peri koin"]},
  { nama:"🌊 Pinggir Pantai", cerita:["Nemu koin di pasir","Bantu turis, dikasih tip","Ikan beruntung kasih koin"]},
];
const LOOT_TABLE = [
  {chance:40,min:0,max:0,label:"😔 Nihil",color:0x95a5a6},
  {chance:30,min:5,max:30,label:"🟡 Koin kecil",color:0xfee75c},
  {chance:20,min:30,max:80,label:"💰 Lumayan!",color:0xf39c12},
  {chance:8,min:80,max:200,label:"🎁 Jackpot kecil!",color:0x2ecc71},
  {chance:2,min:200,max:500,label:"💎 HARTA KARUN!",color:0xe91e63},
];

module.exports={
  data:new SlashCommandBuilder().setName("cariloot").setDescription("🗺️ Jelajahi area random — cari koin & harta! (cooldown 30 menit)"),
  async execute(interaction){
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    const uid=interaction.user.id;
    if(!econ[uid])econ[uid]={coins:0};
    const last=econ[uid].lastLoot||0;
    const sisa=CD-(Date.now()-last);
    if(sisa>0){
      const mnt=Math.ceil(sisa/60000);
      return interaction.reply({content:`⏳ Masih capek jalan! Istirahat **${mnt} menit** dulu.`,ephemeral:true});
    }
    const area=AREAS[Math.floor(Math.random()*AREAS.length)];
    const cerita=area.cerita[Math.floor(Math.random()*area.cerita.length)];
    const roll=Math.random()*100;
    let acc=0,loot=LOOT_TABLE[0];
    for(const l of LOOT_TABLE){acc+=l.chance;if(roll<acc){loot=l;break;}}
    const koin=loot.min>0?Math.floor(Math.random()*(loot.max-loot.min+1))+loot.min:0;
    econ[uid].coins=(econ[uid].coins||0)+koin;
    econ[uid].lastLoot=Date.now();
    fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
    await interaction.reply({embeds:[new EmbedBuilder().setColor(loot.color)
      .setTitle(`${area.nama} — ${loot.label}`)
      .setDescription(`${cerita}\n\n${koin>0?`💰 Dapat **+${koin} koin**!`:"Ga dapet apa-apa kali ini 😢"}\nSaldo: **${econ[uid].coins.toLocaleString()} koin**`)
      .setFooter({text:"Cari loot lagi dalam 30 menit!"})]});
  }
};

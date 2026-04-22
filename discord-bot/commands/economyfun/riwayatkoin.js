const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");

// Middleware: call this from other commands to log transactions
function logTransaksi(uid, amount, keterangan) {
  let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
  if(!econ[uid])econ[uid]={coins:0};
  if(!econ[uid].riwayat)econ[uid].riwayat=[];
  econ[uid].riwayat.unshift({amount,keterangan,ts:Date.now()});
  econ[uid].riwayat=econ[uid].riwayat.slice(0,20); // simpan 20 terakhir
  fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
}

module.exports={
  logTransaksi,
  data:new SlashCommandBuilder().setName("riwayatkoin").setDescription("📜 Lihat 10 riwayat transaksi koin terakhirmu"),
  async execute(interaction){
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    const uid=interaction.user.id;
    const riwayat=(econ[uid]?.riwayat||[]).slice(0,10);
    if(!riwayat.length) return interaction.reply({content:"📭 Belum ada riwayat transaksi.",ephemeral:true});
    const desc=riwayat.map((r,i)=>{
      const tgl=new Date(r.ts).toLocaleDateString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
      return `${r.amount>=0?"🟢":"🔴"} **${r.amount>=0?"+":""}${r.amount} koin** — ${r.keterangan}\n_${tgl}_`;
    }).join("\n\n");
    await interaction.reply({embeds:[new EmbedBuilder().setColor(0x3498db).setTitle("📜 Riwayat Transaksi Koin")
      .setDescription(desc).setFooter({text:`Saldo saat ini: ${(econ[uid]?.coins||0).toLocaleString()} koin`})],ephemeral:true});
  }
};

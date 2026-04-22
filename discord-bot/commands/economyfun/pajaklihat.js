const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");

module.exports={
  data:new SlashCommandBuilder().setName("pajaklihat").setDescription("💸 Cek estimasi pajak mingguan kamu"),
  async execute(interaction){
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    const uid=interaction.user.id;
    const koin=econ[uid]?.coins||0;
    if(koin<=500) return interaction.reply({content:"✅ Kamu tidak kena pajak! Saldo ≤ 500 koin bebas pajak.",ephemeral:true});
    const minPajak=Math.floor(koin*0.01);
    const maxPajak=Math.floor(koin*0.02);
    const totalPajak=Object.values(econ).filter(u=>u&&(u.coins||0)>500).reduce((acc,u)=>acc+Math.floor((u.coins||0)*0.015),0);
    await interaction.reply({embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("💸 Info Pajak Mingguan")
      .setDescription(`**Saldo kamu:** ${koin.toLocaleString()} koin\n**Estimasi pajak (1-2%):** ${minPajak}–${maxPajak} koin\n\n_Pajak dipotong otomatis setiap 7 hari dari saldo >500 koin_\n_Tujuan: mencegah inflasi ekonomi server!_\n\n**Total pajak server minggu ini:** ~${totalPajak.toLocaleString()} koin`)
      .setFooter({text:"Tips: Habisin koin di game/shop sebelum kena pajak!"})]});
  }
};

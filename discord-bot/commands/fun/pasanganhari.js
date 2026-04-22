const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const PDATA = path.join(__dirname,"../../data/pasangan.json");
function loadP(){try{return JSON.parse(fs.readFileSync(PDATA,"utf8"));}catch{return{};}}
function saveP(d){fs.writeFileSync(PDATA,JSON.stringify(d,null,2));}
module.exports={
  data:new SlashCommandBuilder().setName("pasanganhari").setDescription("💑 Random pair dua member jadi 'bestie hari ini'!"),
  async execute(interaction){
    await interaction.deferReply();
    const today=new Date().toDateString();
    const p=loadP();
    const gid=interaction.guildId;
    if(!p[gid])p[gid]={};
    if(p[gid].date===today&&p[gid].pair){
      return interaction.editReply({embeds:[new EmbedBuilder().setColor(0xff69b4).setTitle("💑 Bestie Hari Ini!")
        .setDescription(`Sudah dipilih hari ini!\n\n💕 <@${p[gid].pair[0]}> & <@${p[gid].pair[1]}>\n\n_Besok akan dipilih pasangan baru!_`)]});
    }
    const members = await interaction.guild.members.fetch();
    const aktif = members.filter(m=>!m.user.bot).map(m=>m.id);
    if(aktif.length<2) return interaction.editReply("❌ Member kurang dari 2!");
    const shuffle=[...aktif].sort(()=>Math.random()-0.5);
    const pair=[shuffle[0],shuffle[1]];
    p[gid]={date:today,pair};saveP(p);
    await interaction.editReply({embeds:[new EmbedBuilder().setColor(0xff69b4).setTitle("💑 Bestie Hari Ini!")
      .setDescription(`🎉 Bot random milih:\n\n# 💕 <@${pair[0]}> & <@${pair[1]}>\n\nKalian bestie hari ini! Saling sapa ya~\n\n_Dipilih ulang tiap hari!_`).setTimestamp()]});
  }
};

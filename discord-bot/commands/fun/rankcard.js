const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");
module.exports={
  data:new SlashCommandBuilder().setName("rankcard").setDescription("📊 Lihat kartu rank kamu dengan XP bar dan statistik lengkap")
    .addUserOption(o=>o.setName("member").setDescription("Lihat rank member lain (opsional)").setRequired(false)),
  async execute(interaction){
    const target=interaction.options.getUser("member")||interaction.user;
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    const data=econ[target.id]||{};
    const xp=data.xp||0;const coins=data.coins||0;const level=data.level||1;
    const xpNext=level*100;const xpProgress=xp%100;const bar=Math.round(xpProgress/10);
    const xpBar="█".repeat(bar)+"░".repeat(10-bar);
    const sorted=Object.entries(econ).filter(([k,v])=>!k.includes("anni_")&&v&&(v.xp||0)>0).sort(([,a],[,b])=>(b.xp||0)-(a.xp||0));
    const rank=sorted.findIndex(([id])=>id===target.id)+1;
    const bio=data.bio||"_Belum ada bio_";
    await interaction.reply({embeds:[new EmbedBuilder().setColor(0x5865f2)
      .setTitle(`📊 Rank Card — ${target.username}`)
      .setThumbnail(target.displayAvatarURL())
      .setDescription(`> ${bio}`)
      .addFields(
        {name:"🏅 Level",value:`**${level}**`,inline:true},
        {name:"⭐ XP",value:`**${xp}**`,inline:true},
        {name:"🏆 Rank",value:`**#${rank||"?"}**`,inline:true},
        {name:"💰 Koin",value:`**${coins.toLocaleString()}**`,inline:true},
        {name:"🎮 Game",value:`**${data.gamesPlayed||0}x**`,inline:true},
        {name:"🔥 Streak",value:`**${data.streak||0} hari**`,inline:true},
        {name:`Progress XP (${xpProgress}/${xpNext})`,value:`\`[${xpBar}]\``,inline:false},
      )]});
  }
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const RDATA = path.join(__dirname,"../../data/reviews.json");
function loadR(){try{return JSON.parse(fs.readFileSync(RDATA,"utf8"));}catch{return{};}}
function saveR(d){fs.writeFileSync(RDATA,JSON.stringify(d,null,2));}
const STARS=["⭐","⭐⭐","⭐⭐⭐","⭐⭐⭐⭐","⭐⭐⭐⭐⭐"];
module.exports={
  data:new SlashCommandBuilder().setName("reviewmember").setDescription("⭐ Kasih review positif ke member lain!")
    .addUserOption(o=>o.setName("target").setDescription("Siapa yang mau direview?").setRequired(true))
    .addIntegerOption(o=>o.setName("bintang").setDescription("Rating 1-5 bintang").setRequired(true).setMinValue(1).setMaxValue(5))
    .addStringOption(o=>o.setName("ulasan").setDescription("Ulasan singkat").setRequired(true).setMaxLength(200)),
  async execute(interaction){
    const target=interaction.options.getUser("target");
    const bintang=interaction.options.getInteger("bintang");
    const ulasan=interaction.options.getString("ulasan");
    if(target.bot) return interaction.reply({content:"❌ Tidak bisa review bot!",ephemeral:true});
    if(target.id===interaction.user.id) return interaction.reply({content:"❌ Tidak bisa review diri sendiri!",ephemeral:true});
    let data=loadR();
    if(!data[target.id])data[target.id]={reviews:[]};
    const lastReview=data[target.id].reviews.find(r=>r.from===interaction.user.id);
    if(lastReview&&Date.now()-lastReview.ts<86400000) return interaction.reply({content:"❌ Kamu sudah review orang ini hari ini!",ephemeral:true});
    data[target.id].reviews.unshift({from:interaction.user.id,fromName:interaction.user.username,bintang,ulasan,ts:Date.now()});
    data[target.id].reviews=data[target.id].reviews.slice(0,20);
    saveR(data);
    const avg=(data[target.id].reviews.reduce((a,r)=>a+r.bintang,0)/data[target.id].reviews.length).toFixed(1);
    await interaction.reply({embeds:[new EmbedBuilder().setColor(0xf1c40f).setTitle(`⭐ Review untuk ${target.username}`)
      .setDescription(`${STARS[bintang-1]}\n\n_"${ulasan}"_\n\n— ${interaction.user.username}\n\n**Rating rata-rata:** ${avg}/5 (${data[target.id].reviews.length} ulasan)`)]});
  }
};

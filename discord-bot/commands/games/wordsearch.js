const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const WORDLISTS=[["KUCING","ANJING","IKAN","BURUNG","KELINCI"],["PIZZA","SUSHI","RAMEN","BAKSO","RENDANG"],["SEPAK","BOLA","TENIS","RENANG","TINJU"],["MERAH","BIRU","HIJAU","KUNING","UNGU"]];
function makeGrid(words,size=10){
  const grid=Array.from({length:size},()=>Array(size).fill(" "));
  const placed=[];
  for(const w of words){
    let ok=false;let tries=0;
    while(!ok&&tries<50){
      tries++;
      const dir=Math.random()<0.5?"H":"V";
      if(dir==="H"){const r=Math.floor(Math.random()*size);const c=Math.floor(Math.random()*(size-w.length+1));let fit=true;for(let i=0;i<w.length;i++)if(grid[r][c+i]!==" "&&grid[r][c+i]!==w[i])fit=false;if(fit){for(let i=0;i<w.length;i++)grid[r][c+i]=w[i];placed.push(w);ok=true;}}
      else{const c=Math.floor(Math.random()*size);const r=Math.floor(Math.random()*(size-w.length+1));let fit=true;for(let i=0;i<w.length;i++)if(grid[r+i][c]!==" "&&grid[r+i][c]!==w[i])fit=false;if(fit){for(let i=0;i<w.length;i++)grid[r+i][c]=w[i];placed.push(w);ok=true;}}
    }
  }
  for(let r=0;r<size;r++)for(let c=0;c<size;c++)if(grid[r][c]===" ")grid[r][c]="ABCDEFGHIJKLMNOPQRSTUVWXYZ"[Math.floor(Math.random()*26)];
  return{grid,placed};
}
module.exports={
  data:new SlashCommandBuilder().setName("wordsearch").setDescription("🔍 Word Search! Temukan kata tersembunyi di grid. Ketik semua kata yang ditemukan"),
  async execute(interaction){
    const wl=WORDLISTS[Math.floor(Math.random()*WORDLISTS.length)];
    const{grid,placed}=makeGrid(wl);
    const gridStr=grid.map(r=>r.join(" ")).join("\n");
    await interaction.reply({embeds:[new EmbedBuilder().setColor(0x2c3e50).setTitle("🔍 WORD SEARCH!")
      .setDescription(`\`\`\`\n${gridStr}\n\`\`\`\n\n**Cari kata-kata ini:**\n${placed.map(w=>`🔵 **${w}**`).join("  ")}\n\n⏱️ 2 menit! Ketik kata yang kamu temukan di chat!`)
      .setFooter({text:"Ketik kata satu per satu di chat!"})]});
    const found=new Map();
    const mc=interaction.channel.createMessageCollector({filter:m=>!m.author.bot,time:120_000});
    mc.on("collect",async m=>{
      const ans=m.content.toUpperCase().trim();
      if(placed.includes(ans)&&!found.has(ans)){
        found.set(ans,m.author.id);await m.react("✅");
        if(found.size>=placed.length){
          mc.stop();
          const scores={};found.forEach((uid,w)=>{scores[uid]=(scores[uid]||0)+1;});
          const sorted=Object.entries(scores).sort(([,a],[,b])=>b-a);
          const fs=require("fs"),path=require("path");const EDATA=path.join(__dirname,"../../data/economy.json");
          let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
          const REWARDS=[80,40,20];sorted.forEach(([id],i)=>{const r=REWARDS[i]||0;if(r>0){if(!econ[id])econ[id]={coins:0};econ[id].coins=(econ[id].coins||0)+r;}});
          fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
          interaction.channel.send({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🎉 Semua Kata Ditemukan!")
            .setDescription(sorted.map(([id,s],i)=>`${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} kata**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))]});
        } else m.channel.send({content:`✅ **${ans}** ditemukan oleh <@${m.author.id}>! (${found.size}/${placed.length})`});
      }
    });
    mc.on("end",(_,r)=>{if(r!=="stop"){const scores={};found.forEach((uid)=>{scores[uid]=(scores[uid]||0)+1;});interaction.channel.send({embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("⏰ Waktu Habis!").setDescription(`Kata yang belum ditemukan: ${placed.filter(w=>!found.has(w)).join(", ")}`)]});}});
  }
};

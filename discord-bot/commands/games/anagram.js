const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const KATA=["KUCING","MATAHARI","INDONESIA","SEMANGKA","KOMPUTER","SEKOLAH","BINTANG","PELANGI","KERETA","MANGGA","BUNGA","KERTAS","LAPTOP","PIZZA","MOBIL","MUSIK","PANTAI","GUNUNG","LAUTAN","BURUNG"];
function acak(s){return s.split("").sort(()=>Math.random()-0.5).join("");}
const activeGames=new Map();
module.exports={
  data:new SlashCommandBuilder().setName("anagram").setDescription("🔤 Susun anagram! Siapa paling cepat jawab. Min 2 pemain"),
  async execute(interaction){
    const cid=interaction.channelId;
    if(activeGames.has(cid))return interaction.reply({content:"❌ Sudah aktif!",ephemeral:true});
    const players=[interaction.user.id];
    const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ag_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("ag_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary));
    const joinEmbed=()=>new EmbedBuilder().setColor(0x1abc9c).setTitle("🔤 ANAGRAM").setDescription(`**Pemain:** ${players.map(id=>`<@${id}>`).join(", ")}`).setFooter({text:"8 soal anagram — ketik jawabannya!"});
    const msg=await interaction.reply({embeds:[joinEmbed()],components:[row],fetchReply:true});
    const col=msg.createMessageComponentCollector({time:60_000});
    col.on("collect",async btn=>{
      if(btn.customId==="ag_join"){if(!players.includes(btn.user.id))players.push(btn.user.id);return btn.update({embeds:[joinEmbed()],components:[row]});}
      if(btn.customId==="ag_start"){
        if(btn.user.id!==interaction.user.id)return btn.reply({content:"Hanya host!",ephemeral:true});
        if(players.length<2)return btn.reply({content:"❌ Min 2!",ephemeral:true});
        col.stop("start");activeGames.set(cid,{players:[...players],scores:Object.fromEntries(players.map(id=>[id,0])),round:0,used:new Set()});
        await btn.update({components:[]});playAnagram(cid,interaction.channel);
      }
    });
    col.on("end",(_,r)=>{if(r!=="start"){activeGames.delete(cid);msg.edit({components:[]}).catch(()=>{});}});
  }
};
async function playAnagram(cid,channel){
  const game=activeGames.get(cid);
  if(!game||game.round>=8){
    activeGames.delete(cid);const sorted=Object.entries(game?.scores||{}).sort(([,a],[,b])=>b-a);
    const REWARDS=[80,40,20];const fs=require("fs"),path=require("path");const EDATA=path.join(__dirname,"../../data/economy.json");
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    sorted.forEach(([id],i)=>{const r=REWARDS[i]||0;if(r>0){if(!econ[id])econ[id]={coins:0};econ[id].coins=(econ[id].coins||0)+r;}});
    fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
    return channel.send({embeds:[new EmbedBuilder().setColor(0x1abc9c).setTitle("🔤 Anagram Selesai!").setDescription(sorted.map(([id,s],i)=>`${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} benar**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))]});
  }
  let kata;do{kata=KATA[Math.floor(Math.random()*KATA.length)];}while(game.used.has(kata)&&game.used.size<KATA.length);
  game.used.add(kata);game.round++;
  let acakan;do{acakan=acak(kata);}while(acakan===kata);
  const qMsg=await channel.send({embeds:[new EmbedBuilder().setColor(0x1abc9c).setTitle(`🔤 Anagram ${game.round}/8`).setDescription(`# \`${acakan.split("").join(" ")}\`\n\nSusun huruf di atas jadi kata yang benar!\n⏱️ 20 detik!`)]});
  const mc=channel.createMessageCollector({filter:m=>game.players.includes(m.author.id)&&!m.author.bot,time:20_000});
  let answered=false;
  mc.on("collect",async m=>{
    if(answered)return;
    if(m.content.toUpperCase().trim()===kata){answered=true;mc.stop();game.scores[m.author.id]++;await m.react("✅");
      await qMsg.edit({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle(`✅ Round ${game.round} — Benar!`).setDescription(`<@${m.author.id}> jawab **${kata}**!\n${Object.entries(game.scores).map(([id,s])=>`<@${id}>: ${s}`).join(" | ")}`)]});
      setTimeout(()=>playAnagram(cid,channel),2500);
    }
  });
  mc.on("end",async(_,r)=>{if(r!=="stop"&&!answered){await qMsg.edit({embeds:[new EmbedBuilder().setColor(0xed4245).setTitle(`⏰ Round ${game.round}`).setDescription(`Jawabannya: **${kata}**`)]});setTimeout(()=>playAnagram(cid,channel),2500);}});
}

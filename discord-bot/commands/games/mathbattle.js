const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const activeGames=new Map();
function genSoal(level){
  const ops=["+","-","×","÷"];
  const op=ops[Math.floor(Math.random()*Math.min(level,4))];
  let a,b,ans;
  if(op==="+"){ a=Math.floor(Math.random()*100*level)+1;b=Math.floor(Math.random()*100*level)+1;ans=a+b;}
  else if(op==="-"){a=Math.floor(Math.random()*100*level)+50;b=Math.floor(Math.random()*a)+1;ans=a-b;}
  else if(op==="×"){a=Math.floor(Math.random()*12)+2;b=Math.floor(Math.random()*12)+2;ans=a*b;}
  else{b=Math.floor(Math.random()*10)+2;ans=Math.floor(Math.random()*20)+2;a=b*ans;}
  return{soal:`${a} ${op} ${b} = ?`,ans:`${ans}`};
}
module.exports={
  data:new SlashCommandBuilder().setName("mathbattle").setDescription("🧮 Adu cepat jawab soal matematika! Siapa paling cepat dan akurat"),
  async execute(interaction){
    const cid=interaction.channelId;
    if(activeGames.has(cid))return interaction.reply({content:"❌ Sudah aktif!",ephemeral:true});
    const players=[interaction.user.id];
    const {ActionRowBuilder:AR,ButtonBuilder:BB,ButtonStyle:BS}=require("discord.js");
    const joinRow=new AR().addComponents(new BB().setCustomId("mb_join").setLabel("✋ Ikut!").setStyle(BS.Success),new BB().setCustomId("mb_start").setLabel("▶️ Mulai").setStyle(BS.Primary));
    const joinEmbed=()=>new EmbedBuilder().setColor(0xe91e63).setTitle("🧮 MATH BATTLE").setDescription(`**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(", ")}`).setFooter({text:"10 soal, makin lama makin susah!"});
    const msg=await interaction.reply({embeds:[joinEmbed()],components:[joinRow],fetchReply:true});
    const col=msg.createMessageComponentCollector({time:60_000});
    col.on("collect",async btn=>{
      if(btn.customId==="mb_join"){if(!players.includes(btn.user.id))players.push(btn.user.id);return btn.update({embeds:[joinEmbed()],components:[joinRow]});}
      if(btn.customId==="mb_start"){
        if(btn.user.id!==interaction.user.id)return btn.reply({content:"Hanya host!",ephemeral:true});
        if(players.length<2)return btn.reply({content:"❌ Min 2!",ephemeral:true});
        col.stop("start");const scores=Object.fromEntries(players.map(id=>[id,0]));
        activeGames.set(cid,{players:[...players],scores,round:0});
        await btn.update({embeds:[new EmbedBuilder().setColor(0xe91e63).setTitle("🧮 Math Battle Mulai!")],components:[]});
        playMath(cid,interaction.channel);
      }
    });
    col.on("end",(_,r)=>{if(r!=="start"){activeGames.delete(cid);msg.edit({components:[]}).catch(()=>{});}});
  }
};
async function playMath(cid,channel){
  const game=activeGames.get(cid);
  if(!game||game.round>=10){
    activeGames.delete(cid);
    const sorted=Object.entries(game?.scores||{}).sort(([,a],[,b])=>b-a);
    const REWARDS=[100,50,25];
    const fs=require("fs"),path=require("path");
    const EDATA=path.join(__dirname,"../../data/economy.json");
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    sorted.forEach(([id],i)=>{const r=REWARDS[i]||0;if(r>0){if(!econ[id])econ[id]={coins:0};econ[id].coins=(econ[id].coins||0)+r;}});
    fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
    return channel.send({embeds:[new EmbedBuilder().setColor(0xe91e63).setTitle("🧮 Math Battle Selesai!")
      .setDescription(sorted.map(([id,s],i)=>`${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} benar**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))]});
  }
  const level=Math.floor(game.round/3)+1;
  const {soal,ans}=genSoal(level);
  game.round++;
  const qMsg=await channel.send({embeds:[new EmbedBuilder().setColor(0xe91e63).setTitle(`🧮 Soal ${game.round}/10 — Level ${level}`)
    .setDescription(`# ${soal}\n\nKetik jawaban! ⏱️ 15 detik`)]});
  const mc=channel.createMessageCollector({filter:m=>game.players.includes(m.author.id)&&!m.author.bot,time:15_000});
  let answered=false;
  mc.on("collect",async m=>{
    if(answered)return;
    if(m.content.trim()===ans){answered=true;mc.stop();game.scores[m.author.id]++;await m.react("✅");
      await qMsg.edit({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle(`✅ Soal ${game.round} — Benar!`).setDescription(`<@${m.author.id}> paling cepat!\n**${soal}** = **${ans}**`)]});
      setTimeout(()=>playMath(cid,channel),2500);
    }
  });
  mc.on("end",async(_,r)=>{if(r!=="stop"&&!answered){await qMsg.edit({embeds:[new EmbedBuilder().setColor(0xed4245).setTitle(`⏰ Soal ${game.round} — Tidak ada yang tahu!`).setDescription(`**${soal}** = **${ans}**`)]});setTimeout(()=>playMath(cid,channel),2500);}});
}

const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const SOAL=[
  {desc:"Suhu normal tubuh manusia",ans:37,range:2},{desc:"Air mendidih",ans:100,range:3},
  {desc:"Air membeku",ans:0,range:2},{desc:"Hari cerah di pantai tropis",ans:35,range:5},
  {desc:"Di dalam kulkas",ans:4,range:3},{desc:"Di dalam freezer",ans:-18,range:5},
  {desc:"Udara dingin pegunungan di malam hari",ans:10,range:5},{desc:"Suhu di gurun siang hari",ans:45,range:8},
  {desc:"Suhu nyaman dalam ruangan AC",ans:24,range:3},{desc:"Permukaan Matahari",ans:5500,range:500},
  {desc:"Suhu di kutub utara pada musim dingin",ans:-40,range:10},{desc:"Air mandi yang enak",ans:40,range:5},
];
const activeGames=new Map();
module.exports={
  data:new SlashCommandBuilder().setName("tebaksuhu").setDescription("🌡️ Tebak suhu dari deskripsi! Min 2 pemain"),
  async execute(interaction){
    const cid=interaction.channelId;if(activeGames.has(cid))return interaction.reply({content:"❌ Sudah aktif!",ephemeral:true});
    const players=[interaction.user.id];
    const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ts_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("ts_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary));
    const joinEmbed=()=>new EmbedBuilder().setColor(0xff6b6b).setTitle("🌡️ TEBAK SUHU").setDescription(`**Pemain:** ${players.map(id=>`<@${id}>`).join(", ")}`).setFooter({text:"Bot kasih deskripsi, tebak suhunya dalam °C!"});
    const msg=await interaction.reply({embeds:[joinEmbed()],components:[row],fetchReply:true});
    const col=msg.createMessageComponentCollector({time:60_000});
    col.on("collect",async btn=>{
      if(btn.customId==="ts_join"){if(!players.includes(btn.user.id))players.push(btn.user.id);return btn.update({embeds:[joinEmbed()],components:[row]});}
      if(btn.customId==="ts_start"){if(btn.user.id!==interaction.user.id)return btn.reply({content:"Hanya host!",ephemeral:true});if(players.length<2)return btn.reply({content:"❌ Min 2!",ephemeral:true});
        col.stop("start");activeGames.set(cid,{players:[...players],scores:Object.fromEntries(players.map(id=>[id,0])),round:0,used:new Set()});
        await btn.update({components:[]});playTS(cid,interaction.channel);}
    });
    col.on("end",(_,r)=>{if(r!=="start"){activeGames.delete(cid);msg.edit({components:[]}).catch(()=>{});}});
  }
};
async function playTS(cid,channel){
  const game=activeGames.get(cid);
  if(!game||game.round>=7){
    activeGames.delete(cid);const sorted=Object.entries(game?.scores||{}).sort(([,a],[,b])=>b-a);
    const REWARDS=[75,35,15];const fs=require("fs"),path=require("path");const EDATA=path.join(__dirname,"../../data/economy.json");
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    sorted.forEach(([id],i)=>{const r=REWARDS[i]||0;if(r>0){if(!econ[id])econ[id]={coins:0};econ[id].coins=(econ[id].coins||0)+r;}});
    fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
    return channel.send({embeds:[new EmbedBuilder().setColor(0xff6b6b).setTitle("🌡️ Tebak Suhu Selesai!").setDescription(sorted.map(([id,s],i)=>`${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} benar**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))]});
  }
  let soal;do{soal=SOAL[Math.floor(Math.random()*SOAL.length)];}while(game.used.has(soal.desc)&&game.used.size<SOAL.length);
  game.used.add(soal.desc);game.round++;
  const qMsg=await channel.send({embeds:[new EmbedBuilder().setColor(0xff6b6b).setTitle(`🌡️ Round ${game.round}/7`).setDescription(`**${soal.desc}**\n\nBerapa °C suhunya? Ketik angka!\n⏱️ 20 detik! (toleransi ±${soal.range}°)`)]});
  const mc=channel.createMessageCollector({filter:m=>game.players.includes(m.author.id)&&!m.author.bot,time:20_000});
  let answered=false;
  mc.on("collect",async m=>{
    if(answered)return;
    const tebak=parseFloat(m.content.trim().replace(",","."));
    if(isNaN(tebak))return;
    if(Math.abs(tebak-soal.ans)<=soal.range){answered=true;mc.stop();game.scores[m.author.id]++;await m.react("✅");
      await qMsg.edit({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle(`✅ Round ${game.round} — Tepat!`).setDescription(`<@${m.author.id}> jawab **${tebak}°C** (jawaban: **${soal.ans}°C**)!`)]});
      setTimeout(()=>playTS(cid,channel),2500);}
  });
  mc.on("end",async(_,r)=>{if(r!=="stop"&&!answered){await qMsg.edit({embeds:[new EmbedBuilder().setColor(0xed4245).setTitle(`⏰ Round ${game.round}`).setDescription(`Jawabannya: **${soal.ans}°C** — ${soal.desc}`)]});setTimeout(()=>playTS(cid,channel),2500);}});
}

const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const WARNA=[
  {hex:"#FF0000",nama:"Merah",alt:["red","merah"]},{hex:"#0000FF",nama:"Biru",alt:["blue","biru"]},
  {hex:"#00FF00",nama:"Hijau",alt:["green","hijau"]},{hex:"#FFFF00",nama:"Kuning",alt:["yellow","kuning"]},
  {hex:"#FFA500",nama:"Oranye",alt:["orange","oranye"]},{hex:"#800080",nama:"Ungu",alt:["purple","ungu","violet"]},
  {hex:"#FFC0CB",nama:"Pink",alt:["pink","merah muda"]},{hex:"#A52A2A",nama:"Coklat",alt:["brown","coklat"]},
  {hex:"#808080",nama:"Abu-abu",alt:["gray","grey","abu"]},{hex:"#000000",nama:"Hitam",alt:["black","hitam"]},
  {hex:"#FFFFFF",nama:"Putih",alt:["white","putih"]},{hex:"#00FFFF",nama:"Cyan",alt:["cyan","tosca"]},
  {hex:"#FF69B4",nama:"Hot Pink",alt:["hot pink","pink tua"]},{hex:"#FFD700",nama:"Emas",alt:["gold","emas","golden"]},
  {hex:"#C0C0C0",nama:"Silver",alt:["silver","perak"]},{hex:"#008000",nama:"Hijau Tua",alt:["dark green","hijau tua"]},
  {hex:"#000080",nama:"Navy",alt:["navy","biru gelap","biru tua"]},{hex:"#FF4500",nama:"Oranye Merah",alt:["orangered","merah oranye"]},
];
const activeGames=new Map();
module.exports={
  data:new SlashCommandBuilder().setName("tebakwarna").setDescription("🎨 Tebak nama warna dari kode HEX! Min 2 pemain"),
  async execute(interaction){
    const cid=interaction.channelId;
    if(activeGames.has(cid))return interaction.reply({content:"❌ Sudah aktif!",ephemeral:true});
    const players=[interaction.user.id];
    const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("tw_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("tw_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary));
    const joinEmbed=()=>new EmbedBuilder().setColor(0xe91e63).setTitle("🎨 TEBAK WARNA").setDescription(`**Pemain:** ${players.map(id=>`<@${id}>`).join(", ")}`).setFooter({text:"Bot kasih HEX code, tebak nama warnanya!"});
    const msg=await interaction.reply({embeds:[joinEmbed()],components:[row],fetchReply:true});
    const col=msg.createMessageComponentCollector({time:60_000});
    col.on("collect",async btn=>{
      if(btn.customId==="tw_join"){if(!players.includes(btn.user.id))players.push(btn.user.id);return btn.update({embeds:[joinEmbed()],components:[row]});}
      if(btn.customId==="tw_start"){
        if(btn.user.id!==interaction.user.id)return btn.reply({content:"Hanya host!",ephemeral:true});
        if(players.length<2)return btn.reply({content:"❌ Min 2!",ephemeral:true});
        col.stop("start");activeGames.set(cid,{players:[...players],scores:Object.fromEntries(players.map(id=>[id,0])),round:0,used:new Set()});
        await btn.update({components:[]});playTW(cid,interaction.channel);
      }
    });
    col.on("end",(_,r)=>{if(r!=="start"){activeGames.delete(cid);msg.edit({components:[]}).catch(()=>{});}});
  }
};
async function playTW(cid,channel){
  const game=activeGames.get(cid);
  if(!game||game.round>=8){
    activeGames.delete(cid);const sorted=Object.entries(game?.scores||{}).sort(([,a],[,b])=>b-a);
    const REWARDS=[75,35,15];const fs=require("fs"),path=require("path");const EDATA=path.join(__dirname,"../../data/economy.json");
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    sorted.forEach(([id],i)=>{const r=REWARDS[i]||0;if(r>0){if(!econ[id])econ[id]={coins:0};econ[id].coins=(econ[id].coins||0)+r;}});
    fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
    return channel.send({embeds:[new EmbedBuilder().setColor(0xe91e63).setTitle("🎨 Tebak Warna Selesai!").setDescription(sorted.map(([id,s],i)=>`${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} benar**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))]});
  }
  let w;do{w=WARNA[Math.floor(Math.random()*WARNA.length)];}while(game.used.has(w.hex)&&game.used.size<WARNA.length);
  game.used.add(w.hex);game.round++;
  const color=parseInt(w.hex.replace("#",""),16);
  const qMsg=await channel.send({embeds:[new EmbedBuilder().setColor(color).setTitle(`🎨 Round ${game.round}/8 — Warna apa ini?`)
    .setDescription(`Kode warna: **\`${w.hex}\`**\n\n_(Lihat warna di samping judul embed!)_\n\nKetik nama warnanya! ⏱️ 15 detik`)]});
  const mc=channel.createMessageCollector({filter:m=>game.players.includes(m.author.id)&&!m.author.bot,time:15_000});
  let answered=false;
  mc.on("collect",async m=>{
    if(answered)return;
    const ans=m.content.toLowerCase().trim();
    if(w.alt.some(a=>ans.includes(a))){answered=true;mc.stop();game.scores[m.author.id]++;await m.react("✅");
      await qMsg.edit({embeds:[new EmbedBuilder().setColor(color).setTitle(`✅ Round ${game.round} — Benar!`).setDescription(`<@${m.author.id}> tau!\n**${w.hex}** = **${w.nama}**`)]});
      setTimeout(()=>playTW(cid,channel),2500);
    }
  });
  mc.on("end",async(_,r)=>{if(r!=="stop"&&!answered){await qMsg.edit({embeds:[new EmbedBuilder().setColor(color).setTitle(`⏰ Round ${game.round}`).setDescription(`**${w.hex}** = **${w.nama}**`)]});setTimeout(()=>playTW(cid,channel),2500);}});
}

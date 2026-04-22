const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const NEGARA=[
  {nama:"Jepang",ibu:"Tokyo",bendera:"🇯🇵",hint:"Negara matahari terbit"},
  {nama:"Perancis",ibu:"Paris",bendera:"🇫🇷",hint:"Terkenal dengan menara Eiffel"},
  {nama:"Brazil",ibu:"Brasília",bendera:"🇧🇷",hint:"Negara dengan hutan Amazon"},
  {nama:"Australia",ibu:"Canberra",bendera:"🇦🇺",hint:"Benua sekaligus negara"},
  {nama:"Mesir",ibu:"Kairo",bendera:"🇪🇬",hint:"Terkenal dengan piramida"},
  {nama:"Kanada",ibu:"Ottawa",bendera:"🇨🇦",hint:"Negara daun maple"},
  {nama:"India",ibu:"New Delhi",bendera:"🇮🇳",hint:"Negara Taj Mahal"},
  {nama:"Meksiko",ibu:"Mexico City",bendera:"🇲🇽",hint:"Negara taco dan tequila"},
  {nama:"Argentina",ibu:"Buenos Aires",bendera:"🇦🇷",hint:"Negara Messi"},
  {nama:"Turki",ibu:"Ankara",bendera:"🇹🇷",hint:"Antara Asia dan Eropa"},
  {nama:"Thailand",ibu:"Bangkok",bendera:"🇹🇭",hint:"Negara gajah putih"},
  {nama:"Vietnam",ibu:"Hanoi",bendera:"🇻🇳",hint:"Terkenal dengan pho"},
  {nama:"Belanda",ibu:"Amsterdam",bendera:"🇳🇱",hint:"Negara kincir angin"},
  {nama:"Swedia",ibu:"Stockholm",bendera:"🇸🇪",hint:"Negara IKEA dan ABBA"},
  {nama:"Nigeria",ibu:"Abuja",bendera:"🇳🇬",hint:"Negara paling besar di Afrika"},
];
const MODES=["ibukota","bendera","hint"];
const activeGames=new Map();
module.exports={
  data:new SlashCommandBuilder().setName("countryquiz").setDescription("🌍 Kuis negara! Tebak dari ibukota, bendera, atau hint. Min 2 pemain"),
  async execute(interaction){
    const cid=interaction.channelId;
    if(activeGames.has(cid))return interaction.reply({content:"❌ Sudah aktif!",ephemeral:true});
    const players=[interaction.user.id];
    const row=new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("cq_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("cq_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed=()=>new EmbedBuilder().setColor(0x27ae60).setTitle("🌍 COUNTRY QUIZ").setDescription(`**Pemain (${players.length}):** ${players.map(id=>`<@${id}>`).join(", ")}`).setFooter({text:"10 soal, tebak nama negara!"});
    const msg=await interaction.reply({embeds:[joinEmbed()],components:[row],fetchReply:true});
    const col=msg.createMessageComponentCollector({time:60_000});
    col.on("collect",async btn=>{
      if(btn.customId==="cq_join"){if(!players.includes(btn.user.id))players.push(btn.user.id);return btn.update({embeds:[joinEmbed()],components:[row]});}
      if(btn.customId==="cq_start"){
        if(btn.user.id!==interaction.user.id)return btn.reply({content:"Hanya host!",ephemeral:true});
        if(players.length<2)return btn.reply({content:"❌ Min 2!",ephemeral:true});
        col.stop("start");const scores=Object.fromEntries(players.map(id=>[id,0]));
        activeGames.set(cid,{players:[...players],scores,round:0,used:new Set()});
        await btn.update({components:[]});playCQ(cid,interaction.channel);
      }
    });
    col.on("end",(_,r)=>{if(r!=="start"){activeGames.delete(cid);msg.edit({components:[]}).catch(()=>{});}});
  }
};
async function playCQ(cid,channel){
  const game=activeGames.get(cid);
  if(!game||game.round>=10){
    activeGames.delete(cid);
    const sorted=Object.entries(game?.scores||{}).sort(([,a],[,b])=>b-a);
    const REWARDS=[90,45,20];
    const fs=require("fs"),path=require("path");
    const EDATA=path.join(__dirname,"../../data/economy.json");
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    sorted.forEach(([id],i)=>{const r=REWARDS[i]||0;if(r>0){if(!econ[id])econ[id]={coins:0};econ[id].coins=(econ[id].coins||0)+r;}});
    fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
    return channel.send({embeds:[new EmbedBuilder().setColor(0x27ae60).setTitle("🌍 Country Quiz Selesai!")
      .setDescription(sorted.map(([id,s],i)=>`${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} benar**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))]});
  }
  let negara;do{negara=NEGARA[Math.floor(Math.random()*NEGARA.length)];}while(game.used.has(negara.nama)&&game.used.size<NEGARA.length);
  game.used.add(negara.nama);game.round++;
  const mode=MODES[Math.floor(Math.random()*MODES.length)];
  let prompt="",clue="";
  if(mode==="ibukota"){prompt=`Ibukota **${negara.ibu}** adalah ibukota negara apa?`;clue=negara.ibu;}
  else if(mode==="bendera"){prompt=`# ${negara.bendera}\nBendera ini milik negara apa?`;clue=negara.bendera;}
  else{prompt=`💡 Hint: _${negara.hint}_\n\nNegara apa ini?`;clue=negara.hint;}
  const qMsg=await channel.send({embeds:[new EmbedBuilder().setColor(0x27ae60).setTitle(`🌍 Soal ${game.round}/10`).setDescription(`${prompt}\n\n⏱️ 20 detik!`)]});
  const mc=channel.createMessageCollector({filter:m=>game.players.includes(m.author.id)&&!m.author.bot,time:20_000});
  let answered=false;
  mc.on("collect",async m=>{
    if(answered)return;
    if(m.content.toLowerCase().trim().replace(/\s+/g,"").includes(negara.nama.toLowerCase().replace(/\s+/g,""))){
      answered=true;mc.stop();game.scores[m.author.id]++;await m.react("✅");
      await qMsg.edit({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle(`✅ Soal ${game.round} — Benar!`).setDescription(`<@${m.author.id}> tau!\nJawabannya: **${negara.nama}** ${negara.bendera}`)]});
      setTimeout(()=>playCQ(cid,channel),2500);
    }
  });
  mc.on("end",async(_,r)=>{if(r!=="stop"&&!answered){await qMsg.edit({embeds:[new EmbedBuilder().setColor(0xed4245).setTitle(`⏰ Soal ${game.round} — Tidak ada yang tahu!`).setDescription(`Jawabannya: **${negara.nama}** ${negara.bendera}`)]});setTimeout(()=>playCQ(cid,channel),2500);}});
}

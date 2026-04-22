const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const SOAL=[
  {q:"Ibukota Jepang?",a:"Tokyo"},{ q:"7 × 8 = ?",a:"56"},{ q:"Hewan tercepat di darat?",a:"Cheetah"},
  {q:"Pulau terbesar Indonesia?",a:"Kalimantan"},{ q:"Presiden RI pertama?",a:"Soekarno"},
  {q:"Planet terdekat dari Matahari?",a:"Merkurius"},{ q:"Bahasa resmi Brazil?",a:"Portugis"},
  {q:"√144 = ?",a:"12"},{ q:"Pengarang Harry Potter?",a:"J.K. Rowling"},{ q:"Ibukota Australia?",a:"Canberra"},
  {q:"Berapa jumlah sisi segitiga?",a:"3"},{ q:"Nama lain Gula Merah?",a:"Gula Jawa"},
  {q:"Warna bendera Indonesia?",a:"Merah Putih"},{ q:"1 lusin = berapa?",a:"12"},
];
const activeGames=new Map();
module.exports={
  data:new SlashCommandBuilder().setName("cerdascermat").setDescription("🧠 Cerdas Cermat Tim 2vs2! Jawab soal bergantian"),
  async execute(interaction){
    const cid=interaction.channelId;
    if(activeGames.has(cid))return interaction.reply({content:"❌ Sudah aktif!",ephemeral:true});
    const teams={A:[interaction.user.id],B:[]};
    const joinEmbed=()=>new EmbedBuilder().setColor(0xe74c3c).setTitle("🧠 CERDAS CERMAT 2vs2")
      .setDescription(`**Tim A 🔴:** ${teams.A.map(id=>`<@${id}>`).join(", ")||"_kosong_"}\n**Tim B 🔵:** ${teams.B.map(id=>`<@${id}>`).join(", ")||"_kosong_"}\n\nKlik tombol untuk pilih tim!`)
      .setFooter({text:"Butuh min 2 orang per tim (4 orang total)"});
    const row=new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("cc_a").setLabel("🔴 Tim A").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId("cc_b").setLabel("🔵 Tim B").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("cc_start").setLabel("▶️ Mulai!").setStyle(ButtonStyle.Success),
    );
    const msg=await interaction.reply({embeds:[joinEmbed()],components:[row],fetchReply:true});
    const col=msg.createMessageComponentCollector({time:90_000});
    col.on("collect",async btn=>{
      const uid=btn.user.id;
      if(btn.customId==="cc_a"){teams.A=teams.A.filter(i=>i!==uid);teams.B=teams.B.filter(i=>i!==uid);if(!teams.A.includes(uid))teams.A.push(uid);return btn.update({embeds:[joinEmbed()],components:[row]});}
      if(btn.customId==="cc_b"){teams.A=teams.A.filter(i=>i!==uid);teams.B=teams.B.filter(i=>i!==uid);if(!teams.B.includes(uid))teams.B.push(uid);return btn.update({embeds:[joinEmbed()],components:[row]});}
      if(btn.customId==="cc_start"){
        if(btn.user.id!==interaction.user.id)return btn.reply({content:"Hanya host!",ephemeral:true});
        if(teams.A.length<1||teams.B.length<1)return btn.reply({content:"❌ Masing-masing tim min 1 orang!",ephemeral:true});
        col.stop("start");activeGames.set(cid,{teams,scores:{A:0,B:0},round:0});
        await btn.update({components:[]});
        playRound(cid,interaction.channel);
      }
    });
    col.on("end",(_,r)=>{if(r!=="start"){activeGames.delete(cid);msg.edit({components:[]}).catch(()=>{});}});
  }
};
async function playRound(cid,channel){
  const game=activeGames.get(cid);
  if(!game||game.round>=10){
    activeGames.delete(cid);
    const w=game.scores.A>game.scores.B?"A":"B";
    const loser=w==="A"?"B":"A";
    const fs=require("fs"),path=require("path");
    const EDATA=path.join(__dirname,"../../data/economy.json");
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    game.teams[w].forEach(id=>{if(!econ[id])econ[id]={coins:0};econ[id].coins=(econ[id].coins||0)+80;});
    game.teams[loser].forEach(id=>{if(!econ[id])econ[id]={coins:0};econ[id].coins=(econ[id].coins||0)+20;});
    fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
    return channel.send({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🏆 Cerdas Cermat Selesai!")
      .setDescription(`**Tim A 🔴:** ${game.scores.A} poin\n**Tim B 🔵:** ${game.scores.B} poin\n\n🏆 **Tim ${w} MENANG!** (+80 koin/orang)\nTim ${loser} dapat +20 koin/orang`)]});
  }
  const giliranTim=game.round%2===0?"A":"B";
  const soal=SOAL[Math.floor(Math.random()*SOAL.length)];
  game.round++;
  const anggota=game.teams[giliranTim];
  const qMsg=await channel.send({embeds:[new EmbedBuilder().setColor(giliranTim==="A"?0xe74c3c:0x3498db)
    .setTitle(`🧠 Soal ${game.round}/10 — Giliran Tim ${giliranTim} ${giliranTim==="A"?"🔴":"🔵"}`)
    .setDescription(`**${soal.q}**\n\n⏱️ 15 detik! Ketik jawaban di chat!`)
    .setFooter({text:`Skor — Tim A: ${game.scores.A} | Tim B: ${game.scores.B}`})]});
  const mc=channel.createMessageCollector({filter:m=>anggota.includes(m.author.id)&&!m.author.bot,time:15_000});
  mc.on("collect",async m=>{
    if(m.content.toLowerCase().trim().includes(soal.a.toLowerCase())){
      mc.stop();game.scores[giliranTim]++;
      await m.react("✅");
      await qMsg.edit({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle(`✅ Benar! Tim ${giliranTim} +1 poin!`).setDescription(`Jawaban: **${soal.a}**\n\nSkor — Tim A: ${game.scores.A} | Tim B: ${game.scores.B}`)]});
      setTimeout(()=>playRound(cid,channel),3000);
    }
  });
  mc.on("end",async(_,r)=>{if(r!=="stop"){await qMsg.edit({embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("⏰ Waktu Habis!").setDescription(`Jawaban: **${soal.a}**\n\nSkor — Tim A: ${game.scores.A} | Tim B: ${game.scores.B}`)]});setTimeout(()=>playRound(cid,channel),3000);}});
}

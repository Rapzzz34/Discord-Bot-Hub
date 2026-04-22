const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const WARNA=["🔴","🔵","🟢","🟡"];
const NILAI=["0","1","2","3","4","5","6","7","8","9","Skip","Reverse","Draw2"];
function buatDeck(){const d=[];for(const w of WARNA)for(const n of NILAI)d.push({w,n});return d.sort(()=>Math.random()-0.5);}
function renderTangan(tangan){return tangan.map((k,i)=>`${i+1}: ${k.w}${k.n}`).join(" | ");}
const activeGames=new Map();
module.exports={
  data:new SlashCommandBuilder().setName("kartupas").setDescription("🃏 Kartu PAS — UNO versi mini! Min 2 pemain, max 4"),
  async execute(interaction){
    const cid=interaction.channelId;if(activeGames.has(cid))return interaction.reply({content:"❌ Sudah aktif!",ephemeral:true});
    const players=[interaction.user.id];
    const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("kp_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("kp_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary));
    const joinEmbed=()=>new EmbedBuilder().setColor(0xe74c3c).setTitle("🃏 KARTU PAS (UNO)").setDescription(`**Pemain (${players.length}/4):** ${players.map(id=>`<@${id}>`).join(", ")}`).setFooter({text:"Max 4 pemain. Habiskan semua kartu lebih dulu!"});
    const msg=await interaction.reply({embeds:[joinEmbed()],components:[row],fetchReply:true});
    const col=msg.createMessageComponentCollector({time:60_000});
    col.on("collect",async btn=>{
      if(btn.customId==="kp_join"){if(!players.includes(btn.user.id)&&players.length<4)players.push(btn.user.id);return btn.update({embeds:[joinEmbed()],components:[row]});}
      if(btn.customId==="kp_start"){
        if(btn.user.id!==interaction.user.id)return btn.reply({content:"Hanya host!",ephemeral:true});
        if(players.length<2)return btn.reply({content:"❌ Min 2!",ephemeral:true});
        col.stop("start");
        const deck=buatDeck();
        const tangan={};players.forEach(id=>{tangan[id]=deck.splice(0,5);});
        const topCard=deck.shift();
        const game={players:[...players],tangan,deck,topCard,idx:0,dir:1};
        activeGames.set(cid,game);
        await btn.update({embeds:[new EmbedBuilder().setColor(0xe74c3c).setTitle("🃏 Kartu PAS Mulai!").setDescription(`Kartu awal: **${topCard.w}${topCard.n}**\n\nGiliran pertama: <@${players[0]}>\n\nBot akan DM kartumu!`)],components:[]});
        for(const pid of players){
          try{await interaction.client.users.fetch(pid).then(u=>u.send(`🃏 Kartumu:\n${renderTangan(tangan[pid])}`));}catch{}
        }
        playKartu(cid,interaction.channel,interaction.client);
      }
    });
    col.on("end",(_,r)=>{if(r!=="start"){activeGames.delete(cid);msg.edit({components:[]}).catch(()=>{});}});
  }
};
async function playKartu(cid,channel,client){
  const game=activeGames.get(cid);
  if(!game)return;
  const current=game.players[game.idx];
  const embed=new EmbedBuilder().setColor(0xe74c3c).setTitle("🃏 Giliran Kamu!")
    .setDescription(`Kartu di atas: **${game.topCard.w}${game.topCard.n}**\n\n**Kartumu:**\n${renderTangan(game.tangan[current])}\n\nKetik nomor kartu yang mau dibuang (atau **"draw"** untuk ambil kartu)!\n_Hanya <@${current}> yang bisa_`);
  await channel.send({content:`<@${current}>`,embeds:[embed]});
  const mc=channel.createMessageCollector({filter:m=>m.author.id===current&&!m.author.bot,time:60_000,max:1});
  mc.on("collect",async m=>{
    const tangan=game.tangan[current];
    if(m.content.toLowerCase()==="draw"){
      const kartu=game.deck.shift()||buatDeck()[0];tangan.push(kartu);
      try{await client.users.fetch(current).then(u=>u.send(`🃏 Ambil kartu: **${kartu.w}${kartu.n}**\nKartumu sekarang:\n${renderTangan(tangan)}`));}catch{}
    } else {
      const idx=parseInt(m.content.trim())-1;
      if(isNaN(idx)||idx<0||idx>=tangan.length){await m.reply("❌ Nomor kartu tidak valid!");return playKartu(cid,channel,client);}
      const kartu=tangan[idx];
      if(kartu.w!==game.topCard.w&&kartu.n!==game.topCard.n){await m.reply(`❌ Kartu **${kartu.w}${kartu.n}** tidak cocok!`);return playKartu(cid,channel,client);}
      tangan.splice(idx,1);game.topCard=kartu;
      if(tangan.length===0){
        activeGames.delete(cid);
        const fs=require("fs"),path=require("path");const EDATA=path.join(__dirname,"../../data/economy.json");
        let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
        if(!econ[current])econ[current]={coins:0};econ[current].coins=(econ[current].coins||0)+100;
        fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
        return channel.send({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🃏 KARTU PAS!").setDescription(`<@${current}> **MENANG!** Semua kartu habis!\n\n💰 +100 koin!`)]});
      }
      if(kartu.n==="Skip")game.idx=(game.idx+game.dir*2+game.players.length)%game.players.length;
      else if(kartu.n==="Reverse")game.dir*=-1;
      else if(kartu.n==="Draw2"){const next=game.players[(game.idx+game.dir+game.players.length)%game.players.length];for(let i=0;i<2;i++){const k=game.deck.shift()||buatDeck()[0];game.tangan[next].push(k);}channel.send({content:`<@${next}> ambil 2 kartu karena Draw2!`});}
    }
    game.idx=(game.idx+game.dir+game.players.length)%game.players.length;
    playKartu(cid,channel,client);
  });
  mc.on("end",(_,r)=>{if(r!=="stop"){game.idx=(game.idx+game.dir+game.players.length)%game.players.length;channel.send({content:`⏰ <@${current}> timeout, skip giliran!`});playKartu(cid,channel,client);}});
}

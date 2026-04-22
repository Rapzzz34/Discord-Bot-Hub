const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const SOAL_SUSAH=[
  {q:"Siapa penulis novel '1984'?",a:["george orwell","orwell"]},
  {q:"Rumus kimia air?",a:["h2o"]},
  {q:"Berapa hari dalam 3 tahun (non-kabisat)?",a:["1095"]},
  {q:"Siapa penemu telepon?",a:["alexander graham bell","graham bell","bell"]},
  {q:"Ibukota Islandia?",a:["reykjavik","reykjavík"]},
  {q:"√(2025) = ?",a:["45"]},
  {q:"Dinosaurus terbesar yang pernah ada?",a:["argentinosaurus","patagotitan"]},
  {q:"Berapa jumlah tulang manusia dewasa?",a:["206"]},
  {q:"Siapa pelukis 'Mona Lisa'?",a:["leonardo da vinci","da vinci","leonardo"]},
  {q:"Planet terpanas di tata surya?",a:["venus"]},
  {q:"Bahasa dengan penutur terbanyak di dunia?",a:["mandarin","bahasa mandarin","chinese"]},
  {q:"Berapa kecepatan cahaya? (km/s, bulatkan ribuan terdekat)",a:["300000","299792"]},
];
module.exports={
  data:new SlashCommandBuilder().setName("siapberani").setDescription("🔥 Siapa Berani? — Jawab soal susah, dapet koin besar atau kena penalti!"),
  async execute(interaction){
    const soal=SOAL_SUSAH[Math.floor(Math.random()*SOAL_SUSAH.length)];
    const HADIAH=300,PENALTI=80;
    const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("sb_berani").setLabel(`🔥 BERANI! (+${HADIAH} atau -${PENALTI} koin)`).setStyle(ButtonStyle.Danger));
    const msg=await interaction.reply({embeds:[new EmbedBuilder().setColor(0xff4500).setTitle("🔥 SIAPA BERANI?")
      .setDescription(`Soal susah menanti!\n\n💰 Jawab benar: **+${HADIAH} koin**\n💸 Jawab salah: **-${PENALTI} koin**\n\nSiapa yang berani coba?`)],components:[row],fetchReply:true});
    const col=msg.createMessageComponentCollector({time:30_000,max:1});
    col.on("collect",async btn=>{
      await btn.update({embeds:[new EmbedBuilder().setColor(0xff4500).setTitle("🔥 SOAL!")
        .setDescription(`**${soal.q}**\n\n⏱️ Ketik jawaban dalam **20 detik**!\n_Hanya **${btn.user.username}** yang bisa jawab_`)],components:[]});
      const mc=interaction.channel.createMessageCollector({filter:m=>m.author.id===btn.user.id&&!m.author.bot,time:20_000,max:1});
      mc.on("collect",async m=>{
        const ans=m.content.toLowerCase().trim();
        const benar=soal.a.some(a=>ans.includes(a));
        const fs=require("fs"),path=require("path");
        const EDATA=path.join(__dirname,"../../data/economy.json");
        let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
        const uid=m.author.id;if(!econ[uid])econ[uid]={coins:0};
        if(benar){econ[uid].coins=(econ[uid].coins||0)+HADIAH;}
        else{econ[uid].coins=Math.max(0,(econ[uid].coins||0)-PENALTI);}
        fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
        await m.react(benar?"✅":"❌");
        interaction.channel.send({embeds:[new EmbedBuilder().setColor(benar?0x57f287:0xed4245)
          .setTitle(benar?"✅ BENAR! Pemberani sejati!":"❌ SALAH! Nyesek kan?")
          .setDescription(`Soal: **${soal.q}**\nJawaban benar: **${soal.a[0]}**\n\n<@${uid}> ${benar?`dapat **+${HADIAH} koin**! 🎉`:`kehilangan **${PENALTI} koin** 😭`}`)]});
      });
      mc.on("end",(_,r)=>{if(r!=="stop")interaction.channel.send({content:`⏰ <@${btn.user.id}> ga jawab! Waktu habis~`});});
    });
    col.on("end",(_,r)=>{if(r==="time")msg.edit({content:"⏰ Tidak ada yang berani...",components:[]}).catch(()=>{});});
  }
};

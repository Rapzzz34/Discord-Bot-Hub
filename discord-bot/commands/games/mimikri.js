const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const TOPIK=["Ceritakan hari ini kamu","Ngomong soal makanan favoritmu","Cerita tentang hobi kamu","Bilang sesuatu yang lucu","Curhat soal apa saja","Ngomong soal game favorit","Cerita tentang teman kamu","Bilang sesuatu tentang server ini"];
const activeGames=new Map();
module.exports={
  data:new SlashCommandBuilder().setName("mimikri").setDescription("🎭 Tiru gaya bicara orang lain! Semua vote siapa paling mirip. Min 3 pemain"),
  async execute(interaction){
    const cid=interaction.channelId;if(activeGames.has(cid))return interaction.reply({content:"❌ Sudah aktif!",ephemeral:true});
    const players=[interaction.user.id];
    const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("mm_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("mm_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary));
    const joinEmbed=()=>new EmbedBuilder().setColor(0x8e44ad).setTitle("🎭 MIMIKRI — Tiru Gaya Bicara!").setDescription(`**Pemain (${players.length}):** ${players.map(id=>`<@${id}>`).join(", ")}`).setFooter({text:"Min 3 pemain! Satu orang jadi target, semua coba tiru gaya bicaranya!"});
    const msg=await interaction.reply({embeds:[joinEmbed()],components:[row],fetchReply:true});
    const col=msg.createMessageComponentCollector({time:60_000});
    col.on("collect",async btn=>{
      if(btn.customId==="mm_join"){if(!players.includes(btn.user.id))players.push(btn.user.id);return btn.update({embeds:[joinEmbed()],components:[row]});}
      if(btn.customId==="mm_start"){if(btn.user.id!==interaction.user.id)return btn.reply({content:"Hanya host!",ephemeral:true});if(players.length<3)return btn.reply({content:"❌ Min 3!",ephemeral:true});col.stop("start");
        const target=players[Math.floor(Math.random()*players.length)];
        const topik=TOPIK[Math.floor(Math.random()*TOPIK.length)];
        activeGames.set(cid,{players:[...players],target,topik,jawaban:{},voted:{}});
        await btn.update({embeds:[new EmbedBuilder().setColor(0x8e44ad).setTitle("🎭 Game Dimulai!").setDescription(`Target: <@${target}>\n**Topik:** ${topik}\n\n1️⃣ Dulu <@${target}> tulis jawaban aslinya!\n2️⃣ Lalu semua orang tiru gaya bicara <@${target}>!\n\n⏱️ 2 menit untuk semua menulis!`)],components:[]});
        const mc=interaction.channel.createMessageCollector({filter:m=>players.includes(m.author.id)&&!m.author.bot,time:120_000});
        const game=activeGames.get(cid);
        mc.on("collect",m=>{game.jawaban[m.author.id]=m.content;if(Object.keys(game.jawaban).length>=players.length)mc.stop("done");});
        mc.on("end",async()=>{
          activeGames.delete(cid);
          const allAnswers=Object.entries(game.jawaban);
          if(!allAnswers.length)return interaction.channel.send({content:"Tidak ada yang nulis!"});
          const voteRow=new ActionRowBuilder().addComponents(
            ...allAnswers.slice(0,5).map(([uid],i)=>new ButtonBuilder().setCustomId(`mm_vote_${uid}`).setLabel(`Jawaban ${i+1}`).setStyle(ButtonStyle.Secondary))
          );
          const shownAnswers=allAnswers.map(([uid,ans],i)=>`**Jawaban ${i+1}:** ${ans}${uid===target?" ⭐":""}`).join("\n\n");
          const voteMsg=await interaction.channel.send({embeds:[new EmbedBuilder().setColor(0x8e44ad).setTitle("🗳️ Vote — Mana yang paling mirip gaya bicara target?")
            .setDescription(`Target asli: <@${target}>\n\n${shownAnswers}\n\nVote mana yang paling mirip! ⏱️ 30 detik`)],components:[voteRow]});
          const voteCount={};const voted=new Set();
          const vc=voteMsg.createMessageComponentCollector({filter:m=>players.includes(m.user.id),time:30_000});
          vc.on("collect",async btn2=>{if(voted.has(btn2.user.id))return btn2.reply({content:"Sudah vote!",ephemeral:true});voted.add(btn2.user.id);const uid2=btn2.customId.replace("mm_vote_","");voteCount[uid2]=(voteCount[uid2]||0)+1;await btn2.deferUpdate();});
          vc.on("end",async()=>{
            const winner=Object.entries(voteCount).sort(([,a],[,b])=>b-a)[0]?.[0];
            const fs=require("fs"),path=require("path");const EDATA=path.join(__dirname,"../../data/economy.json");
            let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
            if(winner){if(!econ[winner])econ[winner]={coins:0};econ[winner].coins=(econ[winner].coins||0)+70;}
            fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
            voteMsg.edit({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🎭 Hasil Mimikri!")
              .setDescription(`Paling mirip: <@${winner||"?"}>\n\nTarget aslinya: <@${target}>\n\n${winner?`<@${winner}> dapat **+70 koin**! 🎉`:"Tidak ada yang vote!"}`)],components:[]});
          });
        });
      }
    });
    col.on("end",(_,r)=>{if(r!=="start"){activeGames.delete(cid);msg.edit({components:[]}).catch(()=>{});}});
  }
};

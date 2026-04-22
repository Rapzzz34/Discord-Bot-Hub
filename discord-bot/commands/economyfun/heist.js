const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");
const activeHeists = new Map();

module.exports={
  data:new SlashCommandBuilder().setName("heist").setDescription("🏦 Rampok bank bareng! Min 3 orang, bagi hasil kalau berhasil"),
  async execute(interaction){
    const cid=interaction.channelId;
    if(activeHeists.has(cid)) return interaction.reply({content:"❌ Sudah ada heist aktif!",ephemeral:true});

    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    const uid=interaction.user.id;
    if(!econ[uid])econ[uid]={coins:0};
    const BIAYA=100;
    if((econ[uid].coins||0)<BIAYA) return interaction.reply({content:`❌ Butuh **${BIAYA} koin** untuk mulai heist!`,ephemeral:true});

    const members=[uid];
    const joinEmbed=()=>new EmbedBuilder().setColor(0x2c3e50).setTitle("🏦 RENCANA HEIST!")
      .setDescription(`<@${uid}> mau rampok bank!\n\nBiaya ikut: **${BIAYA} koin** per orang\nMin 3 perampok untuk mulai!\n\n**Tim (${members.length}):**\n${members.map(id=>`<@${id}>`).join(", ")}\n\n⏱️ 60 detik untuk rekrut tim!`)
      .setFooter({text:"Makin banyak orang = makin besar peluang & hadiah!"});
    const row=new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("hj").setLabel("🔫 Ikut Rampok!").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId("hs").setLabel("▶️ MULAI!").setStyle(ButtonStyle.Primary),
    );
    const msg=await interaction.reply({embeds:[joinEmbed()],components:[row],fetchReply:true});
    activeHeists.set(cid,{members,started:false});

    const col=msg.createMessageComponentCollector({time:60_000});
    col.on("collect",async btn=>{
      const g=activeHeists.get(cid);
      if(!g||g.started) return btn.deferUpdate();
      let ec={};try{ec=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
      if(btn.customId==="hj"){
        if(g.members.includes(btn.user.id)) return btn.reply({content:"Sudah ikut!",ephemeral:true});
        if((ec[btn.user.id]?.coins||0)<BIAYA) return btn.reply({content:`❌ Butuh ${BIAYA} koin!`,ephemeral:true});
        g.members.push(btn.user.id);
        return btn.update({embeds:[joinEmbed()],components:[row]});
      }
      if(btn.customId==="hs"){
        if(btn.user.id!==uid) return btn.reply({content:"Hanya host!",ephemeral:true});
        if(g.members.length<3) return btn.reply({content:"❌ Min 3 orang!",ephemeral:true});
        g.started=true;col.stop("start");
        // Potong biaya
        let econ2={};try{econ2=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
        let pool=0;
        g.members.forEach(id=>{if(!econ2[id])econ2[id]={coins:0};econ2[id].coins=Math.max(0,(econ2[id].coins||0)-BIAYA);pool+=BIAYA;});
        // Chance sukses naik seiring anggota: 30% + 10% per orang extra
        const chance=Math.min(90,30+g.members.length*10);
        const sukses=Math.random()*100<chance;
        const bonus=sukses?Math.floor(pool*1.5+Math.random()*500):0;
        const perOrang=sukses?Math.floor(bonus/g.members.length):0;
        if(sukses){g.members.forEach(id=>{econ2[id].coins=(econ2[id].coins||0)+perOrang;});}
        fs.writeFileSync(EDATA,JSON.stringify(econ2,null,2));
        activeHeists.delete(cid);
        const cerita=sukses?`💰 Brankas berhasil dibobol! Total rampasan: **${bonus} koin** dibagi rata **${g.members.length} orang**\n\n🏆 Masing-masing dapat **+${perOrang} koin**!`:"🚨 Kepergok satpam! Kabur tapi uang ikut disita. Semua kehilangan biaya masuk!";
        return btn.update({embeds:[new EmbedBuilder().setColor(sukses?0x57f287:0xed4245).setTitle(sukses?"💰 HEIST BERHASIL!":"🚔 KETANGKEP!").setDescription(`${cerita}\n\nTim: ${g.members.map(id=>`<@${id}>`).join(", ")}\nPeluang sukses: **${chance}%**`)],components:[]});
      }
    });
    col.on("end",(_,r)=>{if(r!=="start"){activeHeists.delete(cid);msg.edit({components:[]}).catch(()=>{});}});
  }
};

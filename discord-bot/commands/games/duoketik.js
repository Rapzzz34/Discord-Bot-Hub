const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const KALIMAT=["kucing makan pizza di atas genteng","discord itu tempat nongkrong paling seru","malam minggu tapi ga ada yang ngajak main","bot rapp paling keren se-nusantara","ngoding tengah malam sambil minum kopi pahit","es teh manis lebih enak dari apapun","tidur adalah hobi terbaik sejuta umat"];
module.exports={
  data:new SlashCommandBuilder().setName("duoketik").setDescription("⌨️ 1v1 typing race langsung! Tantang satu orang")
    .addUserOption(o=>o.setName("lawan").setDescription("Siapa yang mau ditantang?").setRequired(true)),
  async execute(interaction){
    const lawan=interaction.options.getUser("lawan");
    if(lawan.bot||lawan.id===interaction.user.id) return interaction.reply({content:"❌ Pilih orang lain!",ephemeral:true});
    const kalimat=KALIMAT[Math.floor(Math.random()*KALIMAT.length)];
    const {ActionRowBuilder,ButtonBuilder,ButtonStyle}=require("discord.js");
    const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("dk_acc").setLabel("✅ Terima!").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("dk_tolak").setLabel("❌ Tolak").setStyle(ButtonStyle.Danger));
    const msg=await interaction.reply({content:`<@${lawan.id}>`,embeds:[new EmbedBuilder().setColor(0x00b4d8).setTitle("⌨️ TANTANGAN TYPING 1v1!")
      .setDescription(`<@${interaction.user.id}> tantang kamu typing race!\n\n⏱️ 30 detik buat accept`)],components:[row],fetchReply:true});
    const col=msg.createMessageComponentCollector({filter:m=>m.user.id===lawan.id,time:30_000,max:1});
    col.on("collect",async btn=>{
      if(btn.customId==="dk_tolak"){await btn.update({content:"❌ Tantangan ditolak.",components:[]});return;}
      await btn.update({embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("⌨️ SIAP-SIAP...").setDescription("Game mulai dalam 3 detik!\n\n⚠️ Jangan ketik dulu!")],components:[]});
      await new Promise(r=>setTimeout(r,3000));
      await interaction.editReply({embeds:[new EmbedBuilder().setColor(0x00b4d8).setTitle("⌨️ KETIK SEKARANG!")
        .setDescription(`**\`${kalimat}\`**\n\n⏱️ 30 detik!`)],components:[]});
      const start=Date.now();
      const hasil={};
      const mc=interaction.channel.createMessageCollector({filter:m=>[interaction.user.id,lawan.id].includes(m.author.id)&&!m.author.bot,time:30_000});
      mc.on("collect",async msg2=>{
        if(msg2.content.toLowerCase().trim()===kalimat&&!hasil[msg2.author.id]){
          hasil[msg2.author.id]=Date.now()-start;
          await msg2.react(Object.keys(hasil).length===1?"🥇":"🥈");
          if(Object.keys(hasil).length>=2){
            mc.stop();
            const [w,l]=Object.entries(hasil).sort(([,a],[,b])=>a-b);
            const fs=require("fs"),path=require("path");
            const EDATA=path.join(__dirname,"../../data/economy.json");
            let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
            if(!econ[w[0]])econ[w[0]]={coins:0};econ[w[0]].coins=(econ[w[0]].coins||0)+80;
            if(!econ[l[0]])econ[l[0]]={coins:0};econ[l[0]].coins=(econ[l[0]].coins||0)+30;
            fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
            interaction.channel.send({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🏁 Selesai!")
              .setDescription(`🥇 <@${w[0]}> — **${(w[1]/1000).toFixed(2)}s** (+80 koin)\n🥈 <@${l[0]}> — **${(l[1]/1000).toFixed(2)}s** (+30 koin)`)]});
          }
        }
      });
      mc.on("end",(_,r)=>{if(r!=="stop"&&Object.keys(hasil).length<2){const winner=Object.keys(hasil)[0];if(winner)interaction.channel.send({content:`⏰ Waktu habis! <@${winner}> menang karena lawan ga selesai!`});}});
    });
    col.on("end",(_,r)=>{if(r==="time")msg.edit({components:[]}).catch(()=>{});});
  }
};

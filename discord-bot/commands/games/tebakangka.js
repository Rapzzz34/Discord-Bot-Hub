const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const activeGames = new Map();
module.exports={
  data:new SlashCommandBuilder().setName("tebakangka").setDescription("🔢 Tebak angka 1-100! Bot kasih petunjuk lebih besar/kecil. Min 2 pemain")
    .addIntegerOption(o=>o.setName("batas").setDescription("Batas angka maksimal (default 100)").setMinValue(10).setMaxValue(1000)),
  async execute(interaction){
    const cid=interaction.channelId;
    if(activeGames.has(cid)) return interaction.reply({content:"❌ Sudah aktif!",ephemeral:true});
    const batas=interaction.options.getInteger("batas")||100;
    const rahasia=Math.floor(Math.random()*batas)+1;
    const game={rahasia,batas,host:interaction.user.id,tries:{},totalTry:0,started:false};
    activeGames.set(cid,game);
    const {ActionRowBuilder,ButtonBuilder,ButtonStyle}=require("discord.js");
    const players=[interaction.user.id];
    const row=new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("ta_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("ta_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const msg=await interaction.reply({embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle("🔢 TEBAK ANGKA")
      .setDescription(`Bot udah pilih angka **1–${batas}**!\nTebak angka rahasianya — bot kasih petunjuk!\n\n**Pemain (${players.length}):** ${players.map(id=>`<@${id}>`).join(", ")}`)],components:[row],fetchReply:true});
    const col=msg.createMessageComponentCollector({time:60_000});
    col.on("collect",async btn=>{
      if(btn.customId==="ta_join"){if(!players.includes(btn.user.id))players.push(btn.user.id);return btn.update({embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle("🔢 TEBAK ANGKA").setDescription(`Bot pilih angka **1–${batas}**!\n\n**Pemain (${players.length}):** ${players.map(id=>`<@${id}>`).join(", ")}`)],components:[row]});}
      if(btn.customId==="ta_start"){if(btn.user.id!==interaction.user.id)return btn.reply({content:"Hanya host!",ephemeral:true});if(players.length<2)return btn.reply({content:"❌ Min 2!",ephemeral:true});
        game.players=players;game.started=true;col.stop("start");
        await btn.update({embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle("🔢 Game Mulai!").setDescription(`Tebak angka **1–${batas}**! Ketik angka di chat!\n\n⏱️ 3 menit waktu tebak!`)],components:[]});
        const mc=interaction.channel.createMessageCollector({filter:m=>game.players.includes(m.author.id)&&!m.author.bot&&/^\d+$/.test(m.content.trim()),time:180_000});
        mc.on("collect",async msg=>{
          const tebak=parseInt(msg.content.trim());
          if(isNaN(tebak)||tebak<1||tebak>batas)return;
          if(!game.tries[msg.author.id])game.tries[msg.author.id]=0;
          game.tries[msg.author.id]++;game.totalTry++;
          if(tebak===rahasia){
            mc.stop();activeGames.delete(cid);
            const fs=require("fs"),path=require("path");
            const EDATA=path.join(__dirname,"../../data/economy.json");
            let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
            const bonus=Math.max(20,80-game.tries[msg.author.id]*5);
            if(!econ[msg.author.id])econ[msg.author.id]={coins:0};
            econ[msg.author.id].coins=(econ[msg.author.id].coins||0)+bonus;
            fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
            return interaction.channel.send({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🎉 KETEMU!")
              .setDescription(`<@${msg.author.id}> menemukan angka **${rahasia}** dalam **${game.tries[msg.author.id]} tebakan**!\n\nTotal tebakan semua: ${game.totalTry}x\n💰 Bonus: **+${bonus} koin**!`)]});
          }
          await msg.reply(tebak<rahasia?`📈 Terlalu kecil! Coba yang lebih **besar** dari ${tebak}`:`📉 Terlalu besar! Coba yang lebih **kecil** dari ${tebak}`);
        });
        mc.on("end",(_,r)=>{if(r!=="stop"){activeGames.delete(cid);interaction.channel.send({embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("⏰ Waktu Habis!").setDescription(`Angkanya adalah **${rahasia}**! Tidak ada yang berhasil nebak.`)]});}});
      }
    });
    col.on("end",(_,r)=>{if(r!=="start"){activeGames.delete(cid);msg.edit({components:[]}).catch(()=>{});}});
  }
};

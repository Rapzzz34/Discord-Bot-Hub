const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const activeVotes = new Map();
module.exports={
  data:new SlashCommandBuilder().setName("votelagu").setDescription("🎵 Vote lagu yang mau diplay selanjutnya!")
    .addStringOption(o=>o.setName("lagu1").setDescription("Pilihan lagu 1").setRequired(true))
    .addStringOption(o=>o.setName("lagu2").setDescription("Pilihan lagu 2").setRequired(true))
    .addStringOption(o=>o.setName("lagu3").setDescription("Pilihan lagu 3 (opsional)").setRequired(false)),
  async execute(interaction){
    const cid=interaction.channelId;
    if(activeVotes.has(cid)) return interaction.reply({content:"❌ Sudah ada vote aktif!",ephemeral:true});
    const lagu=[interaction.options.getString("lagu1"),interaction.options.getString("lagu2"),interaction.options.getString("lagu3")].filter(Boolean);
    const votes=Object.fromEntries(lagu.map(l=>[l,new Set()]));
    const row=new ActionRowBuilder().addComponents(lagu.map((l,i)=>new ButtonBuilder().setCustomId(`vl_${i}`).setLabel(`🎵 ${l.slice(0,50)}`).setStyle(ButtonStyle.Primary)));
    const getEmbed=()=>new EmbedBuilder().setColor(0x1db954).setTitle("🎵 Vote Lagu!")
      .setDescription(`Pilih lagu yang mau diplay selanjutnya!\n\n${lagu.map((l,i)=>`${["1️⃣","2️⃣","3️⃣"][i]} **${l}** — ${votes[l].size} vote`).join("\n")}\n\n⏱️ 60 detik!`)
      .setFooter({text:`Diinisiasi oleh ${interaction.user.username}`});
    const msg=await interaction.reply({embeds:[getEmbed()],components:[row],fetchReply:true});
    activeVotes.set(cid,true);
    const col=msg.createMessageComponentCollector({time:60_000});
    col.on("collect",async btn=>{
      const i=parseInt(btn.customId.replace("vl_",""));
      const chosen=lagu[i];
      lagu.forEach(l=>votes[l].delete(btn.user.id));
      votes[chosen].add(btn.user.id);
      await btn.update({embeds:[getEmbed()],components:[row]});
    });
    col.on("end",async()=>{
      activeVotes.delete(cid);
      const winner=Object.entries(votes).sort(([,a],[,b])=>b.size-a.size)[0];
      await msg.edit({embeds:[new EmbedBuilder().setColor(0x1db954).setTitle("🎵 Hasil Vote Lagu!")
        .setDescription(`${lagu.map((l,i)=>`${["1️⃣","2️⃣","3️⃣"][i]} **${l}** — ${votes[l].size} vote${l===winner[0]?" 🏆":""}`).join("\n")}\n\n🎶 Lagu terpilih: **${winner[0]}**\n_Gunakan /play untuk main lagunya!_`)],components:[]});
    });
  }
};

const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const activeMoods = new Map();
const MOODS=[{e:"😄",l:"Senang"},{e:"😎",l:"Keren"},{e:"😴",l:"Ngantuk"},{e:"😤",l:"Kesel"},{e:"🥺",l:"Sedih"},{e:"🤩",l:"Excited"},{e:"😂",l:"Ketawa"},{e:"🤔",l:"Bingung"}];
module.exports={
  data:new SlashCommandBuilder().setName("moodserver").setDescription("🌈 Poll mood server hari ini! Semua ikut vote"),
  async execute(interaction){
    const cid=interaction.channelId;if(activeMoods.has(cid)) return interaction.reply({content:"❌ Sudah ada poll mood aktif!",ephemeral:true});
    const votes=Object.fromEntries(MOODS.map(m=>[m.e,new Set()]));
    const rows=[
      new ActionRowBuilder().addComponents(MOODS.slice(0,4).map(m=>new ButtonBuilder().setCustomId(`ms_${m.e}`).setLabel(`${m.e} ${m.l}`).setStyle(ButtonStyle.Secondary))),
      new ActionRowBuilder().addComponents(MOODS.slice(4).map(m=>new ButtonBuilder().setCustomId(`ms_${m.e}`).setLabel(`${m.e} ${m.l}`).setStyle(ButtonStyle.Secondary))),
    ];
    const getEmbed=()=>new EmbedBuilder().setColor(0xf39c12).setTitle("🌈 Mood Server Hari Ini!")
      .setDescription(`Hari ini kamu ngerasa gimana?\n\n${MOODS.map(m=>`${m.e} **${m.l}**: ${votes[m.e].size} orang`).join("\n")}\n\n⏱️ 5 menit!`)
      .setTimestamp();
    const msg=await interaction.reply({embeds:[getEmbed()],components:rows,fetchReply:true});
    activeMoods.set(cid,true);
    const col=msg.createMessageComponentCollector({time:300_000});
    col.on("collect",async btn=>{
      const e=btn.customId.replace("ms_","");
      MOODS.forEach(m=>votes[m.e].delete(btn.user.id));
      votes[e].add(btn.user.id);
      await btn.update({embeds:[getEmbed()],components:rows});
    });
    col.on("end",async()=>{
      activeMoods.delete(cid);
      const winner=Object.entries(votes).sort(([,a],[,b])=>b.size-a.size)[0];
      const moodLabel=MOODS.find(m=>m.e===winner[0])?.l||winner[0];
      await msg.edit({embeds:[new EmbedBuilder().setColor(0xf39c12).setTitle("🌈 Hasil Mood Server!")
        .setDescription(`${MOODS.map(m=>`${m.e} **${m.l}**: ${votes[m.e].size} orang${m.e===winner[0]?" 🏆":""}`).join("\n")}\n\n**Mood server hari ini: ${winner[0]} ${moodLabel}!**`)],components:[]});
    });
  }
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rep")
    .setDescription("👍 Beri reputasi ke user lain (1x per hari)")
    .addUserOption(o=>o.setName("user").setDescription("User yang mau dikasih rep").setRequired(true)),

  async execute(interaction) {
    const target = interaction.options.getUser("user");
    if(target.id===interaction.user.id) return interaction.reply({content:"❌ Nggak bisa kasih rep ke diri sendiri!",ephemeral:true});
    if(target.bot) return interaction.reply({content:"❌ Bot nggak butuh rep 🤖",ephemeral:true});

    let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
    const uid=interaction.user.id,tid=target.id;
    if(!data[uid]) data[uid]={coins:0};
    if(!data[tid]) data[tid]={coins:0};
    if(!data[tid].rep) data[tid].rep=0;
    if(!data[uid].lastRep) data[uid].lastRep={};

    const lastRep = data[uid].lastRep[tid]||0;
    const sudahHari = Date.now()-lastRep < 86_400_000;
    if(sudahHari) {
      const sisa = 86_400_000-(Date.now()-lastRep);
      const j=Math.floor(sisa/3600000),m=Math.floor((sisa%3600000)/60000);
      return interaction.reply({content:`❌ Udah kasih rep ke **${target.username}** hari ini! Tunggu **${j}j ${m}m** lagi.`,ephemeral:true});
    }

    data[tid].rep++;
    data[uid].lastRep[tid]=Date.now();
    fs.writeFileSync(DATA,JSON.stringify(data,null,2));

    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("👍 Rep Diberikan!")
      .setDescription(`**${interaction.user.username}** memberikan reputasi ke **${target.username}**!\n\n⭐ Total rep ${target.username}: **${data[tid].rep}**`)] });
  },
};

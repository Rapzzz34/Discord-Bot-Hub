const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");
const active = new Map();
module.exports.active = active;

module.exports = {
  active,
  data: new SlashCommandBuilder()
    .setName("minta")
    .setDescription("🙏 Minta koin dari user lain — dia bisa acc atau tolak")
    .addUserOption(o=>o.setName("target").setDescription("Siapa yang mau dimintai koin").setRequired(true))
    .addIntegerOption(o=>o.setName("jumlah").setDescription("Berapa koin yang diminta").setRequired(true).setMinValue(1).setMaxValue(5000))
    .addStringOption(o=>o.setName("alasan").setDescription("Alasan minta koin (opsional)")),

  async handleAcc(interaction, gameId) {
    const req = active.get(gameId);
    if(!req) return interaction.reply({content:"❌ Request sudah kadaluarsa!",ephemeral:true});
    if(interaction.user.id!==req.targetId) return interaction.reply({content:"❌ Bukan buat kamu!",ephemeral:true});
    active.delete(gameId);
    let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
    if((data[req.targetId]?.coins||0)<req.jumlah)
      return interaction.update({embeds:[new EmbedBuilder().setColor(0xed4245).setDescription("❌ Koin kamu nggak cukup untuk dikasih!")],components:[]});
    data[req.targetId].coins-=req.jumlah;
    data[req.requesterId]=(data[req.requesterId]||{coins:0});
    data[req.requesterId].coins=(data[req.requesterId].coins||0)+req.jumlah;
    fs.writeFileSync(DATA,JSON.stringify(data,null,2));
    await interaction.update({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("✅ Request Diterima!")
      .setDescription(`<@${req.targetId}> memberikan **${req.jumlah} koin** kepada <@${req.requesterId}>!`)],components:[]});
  },

  async handleTolak(interaction, gameId) {
    const req = active.get(gameId);
    if(!req) return interaction.reply({content:"❌ Request kadaluarsa!",ephemeral:true});
    if(interaction.user.id!==req.targetId) return interaction.reply({content:"❌ Bukan buat kamu!",ephemeral:true});
    active.delete(gameId);
    await interaction.update({embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("❌ Request Ditolak")
      .setDescription(`<@${req.targetId}> menolak permintaan **${req.jumlah} koin** dari <@${req.requesterId}>.`)],components:[]});
  },

  async execute(interaction) {
    const target  = interaction.options.getUser("target");
    const jumlah  = interaction.options.getInteger("jumlah");
    const alasan  = interaction.options.getString("alasan")||"nggak ada alasan";
    if(target.id===interaction.user.id) return interaction.reply({content:"❌ Masa minta ke diri sendiri 😂",ephemeral:true});
    if(target.bot) return interaction.reply({content:"❌ Bot nggak bisa kasih koin!",ephemeral:true});

    const gameId = `minta_${interaction.user.id}_${Date.now()}`;
    active.set(gameId,{ requesterId:interaction.user.id, targetId:target.id, jumlah });
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`minta_acc_${gameId}`).setLabel("✅ Kasih").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId(`minta_tolak_${gameId}`).setLabel("❌ Tolak").setStyle(ButtonStyle.Danger),
    );
    await interaction.reply({
      content:`${target}`,
      embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("🙏 Ada yang Minta Koin!")
        .setDescription(`<@${interaction.user.id}> minta **${jumlah} koin** ke kamu.\n\n**Alasan:** ${alasan}\n\n${target.username}, kamu mau kasih atau nggak?`)],
      components:[row],
    });
    setTimeout(()=>active.delete(gameId), 5*60*1000);
  },
};

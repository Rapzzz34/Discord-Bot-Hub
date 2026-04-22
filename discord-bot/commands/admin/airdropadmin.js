const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");

module.exports={
  data:new SlashCommandBuilder().setName("airdropadmin").setDescription("🎁 [Admin] Drop koin ke semua member aktif sekaligus")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addIntegerOption(o=>o.setName("jumlah").setDescription("Koin per orang").setRequired(true).setMinValue(1).setMaxValue(10000))
    .addStringOption(o=>o.setName("alasan").setDescription("Alasan airdrop").setRequired(false)),
  async execute(interaction){
    await interaction.deferReply();
    const jumlah=interaction.options.getInteger("jumlah");
    const alasan=interaction.options.getString("alasan")||"Hadiah dari Admin!";
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    const aktif=Object.keys(econ).filter(uid=>!uid.includes("anni_")&&econ[uid]&&(econ[uid].xp||0)>0);
    if(!aktif.length) return interaction.editReply("❌ Belum ada member aktif!");
    aktif.forEach(uid=>{if(!econ[uid])econ[uid]={coins:0};econ[uid].coins=(econ[uid].coins||0)+jumlah;});
    fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
    await interaction.editReply({embeds:[new EmbedBuilder().setColor(0xf1c40f)
      .setTitle("🎁 AIRDROP BERHASIL!")
      .setDescription(`**${jumlah} koin** dibagikan ke **${aktif.length} member** aktif!\n\nTotal koin disebarkan: **${(jumlah*aktif.length).toLocaleString()} koin**\n\n💬 Alasan: _${alasan}_`)
      .setFooter({text:`Dieksekusi oleh ${interaction.user.username}`})]});
  }
};

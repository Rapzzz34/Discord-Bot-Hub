const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");
const BADGES=[
  {id:"first_daily",icon:"📅",nama:"Hari Pertama",desc:"Pertama kali claim daily"},
  {id:"win_game",icon:"🏆",nama:"Pemenang",desc:"Menang game pertama kali"},
  {id:"rich",icon:"💰",nama:"Sultan",desc:"Punya 10.000+ koin"},
  {id:"active",icon:"🗣️",nama:"Cerewet",desc:"Chat 1000+ pesan di server"},
  {id:"level10",icon:"⭐",nama:"Level 10",desc:"Mencapai level 10"},
  {id:"heist_success",icon:"🏦",nama:"Perampok",desc:"Berhasil heist pertama"},
  {id:"gambler",icon:"🎰",nama:"Penjudi",desc:"Main slot 10x"},
  {id:"social",icon:"🤝",nama:"Sosialita",desc:"Bergabung ke 3 kolaborasi"},
  {id:"streak7",icon:"🔥",nama:"7 Hari Streak",desc:"Daily streak 7 hari berturut"},
];
module.exports={
  data:new SlashCommandBuilder().setName("lencana").setDescription("🏅 Lihat semua lencana/badge yang kamu miliki")
    .addUserOption(o=>o.setName("member").setDescription("Cek lencana member lain (opsional)").setRequired(false)),
  async execute(interaction){
    const target=interaction.options.getUser("member")||interaction.user;
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    const badges=econ[target.id]?.badges||[];
    const desc=BADGES.map(b=>{
      const owned=badges.includes(b.id);
      return `${owned?b.icon:"⬜"} **${b.nama}**${owned?" ✅":""}\n_${b.desc}_`;
    }).join("\n\n");
    await interaction.reply({embeds:[new EmbedBuilder().setColor(0xf1c40f).setTitle(`🏅 Lencana — ${target.username}`)
      .setDescription(desc).setThumbnail(target.displayAvatarURL()).setFooter({text:`${badges.length}/${BADGES.length} lencana dimiliki`})]});
  }
};

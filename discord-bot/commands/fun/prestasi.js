const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");
const ACHIEVEMENTS=[
  {id:"first_login",icon:"🌟",nama:"Selamat Datang!",desc:"Pertama kali main bot",syarat:"Otomatis"},
  {id:"coin100",icon:"💵",nama:"Kantong Tebal",desc:"Punya 100+ koin",syarat:"Saldo ≥ 100"},
  {id:"coin1000",icon:"💰",nama:"Jutawan",desc:"Punya 1.000+ koin",syarat:"Saldo ≥ 1.000"},
  {id:"coin10000",icon:"💎",nama:"Sultan Server",desc:"Punya 10.000+ koin",syarat:"Saldo ≥ 10.000"},
  {id:"level5",icon:"⭐",nama:"Naik Kelas",desc:"Reach level 5",syarat:"Level ≥ 5"},
  {id:"level10",icon:"🌠",nama:"Veteran",desc:"Reach level 10",syarat:"Level ≥ 10"},
  {id:"game10",icon:"🎮",nama:"Gamer",desc:"Main 10 game",syarat:"10x game dimainkan"},
  {id:"win5",icon:"🏆",nama:"Jawara",desc:"Menang 5 game",syarat:"5x game dimenangkan"},
  {id:"daily7",icon:"🔥",nama:"Rajin Bangun",desc:"7 hari streak daily",syarat:"Streak 7 hari"},
  {id:"social5",icon:"🤝",nama:"Sahabat Semua",desc:"Kirim 5 pujian",syarat:"5x /pujian digunakan"},
];
module.exports={
  data:new SlashCommandBuilder().setName("prestasi").setDescription("🏆 Lihat pencapaian/achievement kamu di server")
    .addUserOption(o=>o.setName("member").setDescription("Lihat prestasi member lain (opsional)").setRequired(false)),
  async execute(interaction){
    const target=interaction.options.getUser("member")||interaction.user;
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    const data=econ[target.id]||{};
    const coins=data.coins||0;const level=data.level||1;
    const earned=new Set(data.achievements||[]);
    // Auto-detect
    if(coins>=100)earned.add("coin100");if(coins>=1000)earned.add("coin1000");if(coins>=10000)earned.add("coin10000");
    if(level>=5)earned.add("level5");if(level>=10)earned.add("level10");
    const desc=ACHIEVEMENTS.map(a=>`${earned.has(a.id)?a.icon:"⬛"} **${a.nama}** ${earned.has(a.id)?"✅":""}\n_${a.desc}_ — ${a.syarat}`).join("\n\n");
    await interaction.reply({embeds:[new EmbedBuilder().setColor(0xf1c40f).setTitle(`🏆 Prestasi — ${target.username}`)
      .setDescription(desc).setThumbnail(target.displayAvatarURL()).setFooter({text:`${earned.size}/${ACHIEVEMENTS.length} achievement`})]});
  }
};

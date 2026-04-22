const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");
module.exports={
  data:new SlashCommandBuilder().setName("koleksi").setDescription("🎒 Lihat koleksi item, karakter gacha, dan badge kamu")
    .addUserOption(o=>o.setName("member").setDescription("Lihat koleksi member lain (opsional)").setRequired(false)),
  async execute(interaction){
    const target=interaction.options.getUser("member")||interaction.user;
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    const data=econ[target.id]||{};
    const gacha=data.gachaCollection||[];
    const badges=data.badges||[];
    const saham=Object.entries(data.saham||{}).filter(([,v])=>v>0);
    const gadai=data.gadai?`**${data.gadai.item}** (digadai ${data.gadai.nilai} koin)`:"_Tidak ada_";
    const embed=new EmbedBuilder().setColor(0x9b59b6).setTitle(`🎒 Koleksi — ${target.username}`).setThumbnail(target.displayAvatarURL());
    embed.addFields(
      {name:"🎴 Karakter Gacha",value:gacha.length?gacha.slice(-10).join(", "):`_Belum ada (gunakan /gacha)_`,inline:false},
      {name:"🏅 Lencana",value:badges.length?`${badges.length} lencana dimiliki`:`_Belum ada_`,inline:true},
      {name:"📈 Saham",value:saham.length?saham.map(([k,v])=>`${k}: ${v}lbr`).join(", "):`_Tidak ada_`,inline:true},
      {name:"🏦 Gadaian",value:gadai,inline:false},
      {name:"💰 Total Koin",value:`${(data.coins||0).toLocaleString()}`,inline:true},
      {name:"⭐ Level",value:`${data.level||1}`,inline:true},
    );
    await interaction.reply({embeds:[embed]});
  }
};

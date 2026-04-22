const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");
module.exports={
  data:new SlashCommandBuilder().setName("bio").setDescription("📝 Set atau lihat bio di kartu profil bot kamu")
    .addSubcommand(s=>s.setName("set").setDescription("Set bio kamu")
      .addStringOption(o=>o.setName("teks").setDescription("Bio kamu (max 150 karakter)").setRequired(true).setMaxLength(150)))
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat bio member")
      .addUserOption(o=>o.setName("member").setDescription("Member yang mau dilihat (opsional)").setRequired(false)))
    .addSubcommand(s=>s.setName("hapus").setDescription("Hapus bio kamu")),
  async execute(interaction){
    const sub=interaction.options.getSubcommand();
    const uid=interaction.user.id;
    let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    if(!econ[uid])econ[uid]={coins:0};
    if(sub==="set"){
      const teks=interaction.options.getString("teks");
      econ[uid].bio=teks;
      fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({content:`✅ Bio kamu berhasil diset!\n_"${teks}"_`,ephemeral:true});
    }
    if(sub==="lihat"){
      const target=interaction.options.getUser("member")||interaction.user;
      const bio=econ[target.id]?.bio||"_Belum ada bio. Set dengan /bio set_";
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0x3498db).setTitle(`📝 Bio — ${target.username}`)
        .setDescription(`> _"${bio}"_`).setThumbnail(target.displayAvatarURL())]});
    }
    if(sub==="hapus"){
      delete econ[uid].bio;fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({content:"✅ Bio dihapus!",ephemeral:true});
    }
  }
};

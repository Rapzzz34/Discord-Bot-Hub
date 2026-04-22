const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const fs = require("fs"), path = require("path");
const ALOG = path.join(__dirname,"../../data/anonlog.json");
function loadLog(){try{return JSON.parse(fs.readFileSync(ALOG,"utf8"));}catch{return[];}}
function saveLog(d){fs.writeFileSync(ALOG,JSON.stringify(d.slice(-200),null,2));}
module.exports={
  data:new SlashCommandBuilder().setName("anonpesan").setDescription("🕵️ Kirim pesan anonim ke channel ini — Admin bisa lacak pengirimnya")
    .addStringOption(o=>o.setName("pesan").setDescription("Isi pesanmu").setRequired(true).setMaxLength(400)),
  async execute(interaction){
    const pesan=interaction.options.getString("pesan");
    const log=loadLog();
    log.push({uid:interaction.user.id,user:interaction.user.username,pesan,channelId:interaction.channelId,ts:Date.now()});
    saveLog(log);
    await interaction.reply({content:"✅ Pesan anonim kamu sudah dikirim!",ephemeral:true});
    await interaction.channel.send({embeds:[new EmbedBuilder().setColor(0x2c3e50).setTitle("📬 Pesan Anonim")
      .setDescription(`> _"${pesan}"_\n\n— 🕵️ Pengirim Anonim`)
      .setFooter({text:"Konten ilegal atau bullying bisa dilacak admin • Gunakan dengan bijak"})]});
  }
};

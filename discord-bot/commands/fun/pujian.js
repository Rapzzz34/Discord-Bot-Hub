const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
module.exports={
  data:new SlashCommandBuilder().setName("pujian").setDescription("💌 Kirim pujian anonim ke member lain lewat DM bot")
    .addUserOption(o=>o.setName("target").setDescription("Siapa yang mau dipuji?").setRequired(true))
    .addStringOption(o=>o.setName("pesan").setDescription("Isi pujiannya").setRequired(true).setMaxLength(300)),
  async execute(interaction){
    const target=interaction.options.getUser("target");
    const pesan=interaction.options.getString("pesan");
    if(target.bot) return interaction.reply({content:"❌ Tidak bisa kirim ke bot!",ephemeral:true});
    if(target.id===interaction.user.id) return interaction.reply({content:"❌ Tidak bisa puji diri sendiri!",ephemeral:true});
    try {
      await target.send({embeds:[new EmbedBuilder().setColor(0xff69b4).setTitle("💌 Kamu dapat pujian anonim!")
        .setDescription(`> _"${pesan}"_\n\n_— Seseorang di server **${interaction.guild.name}**_`)
        .setFooter({text:"Terus semangat! Ada orang yang peduli sama kamu 💕"})]});
      await interaction.reply({content:`✅ Pujian kamu sudah dikirim ke ${target.username}!`,ephemeral:true});
    } catch {
      await interaction.reply({content:"❌ Tidak bisa kirim DM ke user ini (DM mungkin tertutup).",ephemeral:true});
    }
  }
};

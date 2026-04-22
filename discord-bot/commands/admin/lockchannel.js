const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
module.exports={
  data:new SlashCommandBuilder().setName("lockchannel").setDescription("🔒 [Admin] Lock/unlock channel dengan cepat")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addStringOption(o=>o.setName("aksi").setDescription("Lock atau unlock?").setRequired(true).addChoices({name:"🔒 Lock",value:"lock"},{name:"🔓 Unlock",value:"unlock"}))
    .addStringOption(o=>o.setName("alasan").setDescription("Alasan (opsional)").setRequired(false)),
  async execute(interaction){
    const aksi=interaction.options.getString("aksi");
    const alasan=interaction.options.getString("alasan")||"Tidak ada alasan";
    const ch=interaction.channel;
    const everyone=interaction.guild.roles.everyone;
    try{
      if(aksi==="lock"){
        await ch.permissionOverwrites.edit(everyone,{SendMessages:false});
        await interaction.reply({embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("🔒 Channel Dikunci!")
          .setDescription(`Channel <#${ch.id}> dikunci!\n**Alasan:** ${alasan}\n\nMember tidak bisa mengirim pesan.`)]});
      } else {
        await ch.permissionOverwrites.edit(everyone,{SendMessages:null});
        await interaction.reply({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🔓 Channel Dibuka!")
          .setDescription(`Channel <#${ch.id}> dibuka kembali!\n**Alasan:** ${alasan}`)]});
      }
    }catch{await interaction.reply({content:"❌ Tidak punya permission!",ephemeral:true});}
  }
};

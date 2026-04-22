const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
module.exports={
  data:new SlashCommandBuilder().setName("slowmode").setDescription("⏱️ [Admin] Set slowmode channel dengan cepat")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addIntegerOption(o=>o.setName("detik").setDescription("Slowmode dalam detik (0 = matikan)").setRequired(true).setMinValue(0).setMaxValue(21600))
    .addChannelOption(o=>o.setName("channel").setDescription("Channel target (default: channel ini)").setRequired(false)),
  async execute(interaction){
    const detik=interaction.options.getInteger("detik");
    const ch=interaction.options.getChannel("channel")||interaction.channel;
    try{
      await ch.setRateLimitPerUser(detik,`Diset oleh ${interaction.user.username}`);
      const status=detik===0?"dimatikan 🟢":`${detik} detik 🔴`;
      await interaction.reply({embeds:[new EmbedBuilder().setColor(detik?0xed4245:0x57f287).setTitle("⏱️ Slowmode Diupdate")
        .setDescription(`Channel: <#${ch.id}>\nSlowmode: **${status}**`)]});
    }catch{await interaction.reply({content:"❌ Tidak punya permission!",ephemeral:true});}
  }
};

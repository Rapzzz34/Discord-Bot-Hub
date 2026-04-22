const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const FRAMES=["✦━━━━━━━━━━━━✦","❈━━━━━━━━━━━━❈","◈━━━━━━━━━━━━◈","⋆━━━━━━━━━━━━⋆","꧁━━━━━━━━━━━━꧂"];
const DECOS=["✨","🌸","⭐","💫","🎀","🔮","🌙","☁️","🦋","🌺"];
module.exports={
  data:new SlashCommandBuilder().setName("tandatangan").setDescription("✍️ Buat signature card aesthetic untuk profil Discord kamu!")
    .addStringOption(o=>o.setName("nama").setDescription("Nama/username kamu").setRequired(true))
    .addStringOption(o=>o.setName("tagline").setDescription("Kata-kata favorit/motto").setRequired(false))
    .addStringOption(o=>o.setName("hobi").setDescription("Hobi/hal yang kamu suka").setRequired(false)),
  async execute(interaction){
    const nama=interaction.options.getString("nama");
    const tagline=interaction.options.getString("tagline")||"Just vibin' ✨";
    const hobi=interaction.options.getString("hobi")||"Discord";
    const frame=FRAMES[Math.floor(Math.random()*FRAMES.length)];
    const d1=DECOS[Math.floor(Math.random()*DECOS.length)];
    const d2=DECOS[Math.floor(Math.random()*DECOS.length)];
    const colors=[0xff69b4,0x9b59b6,0x3498db,0x1abc9c,0xf39c12,0xe74c3c];
    const color=colors[Math.floor(Math.random()*colors.length)];
    const sig=`${frame}\n${d1}  **${nama.toUpperCase()}**  ${d2}\n_"${tagline}"_\n\n❤️ Suka: **${hobi}**\n📅 Bergabung: ${new Date().getFullYear()}\n\n${frame}`;
    await interaction.reply({embeds:[new EmbedBuilder().setColor(color).setTitle("✍️ Signature Card").setDescription(sig)
      .setThumbnail(interaction.user.displayAvatarURL()).setFooter({text:"Copy & paste di bio Discord kamu!"})],ephemeral:false});
  }
};

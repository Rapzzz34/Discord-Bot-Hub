const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const fs = require("fs"), path = require("path");
const WDATA = path.join(__dirname,"../../data/warnings.json");
function loadW(){try{return JSON.parse(fs.readFileSync(WDATA,"utf8"));}catch{return{};}}
module.exports={
  data:new SlashCommandBuilder().setName("warnlist").setDescription("📋 [Admin/Mod] Lihat semua peringatan member")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o=>o.setName("member").setDescription("Filter per member (opsional)").setRequired(false))
    .addIntegerOption(o=>o.setName("halaman").setDescription("Halaman (default 1)").setRequired(false).setMinValue(1)),
  async execute(interaction){
    const target=interaction.options.getUser("member");
    const halaman=interaction.options.getInteger("halaman")||1;
    const data=loadW();
    let warns=[];
    if(target){
      const gw=data[interaction.guildId];
      warns=(gw?.filter(w=>w.userId===target.id)||[]).map(w=>({...w,userName:target.username}));
    } else {
      const gw=data[interaction.guildId]||[];
      warns=gw;
    }
    if(!warns.length) return interaction.reply({content:`📭 Tidak ada peringatan${target?` untuk ${target.username}`:""}!`,ephemeral:true});
    const perHal=5;const start=(halaman-1)*perHal;const slice=warns.slice(start,start+perHal);
    const desc=slice.map((w,i)=>{
      const tgl=new Date(w.timestamp||w.ts||Date.now()).toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"});
      return `**${start+i+1}.** <@${w.userId}>\n_${w.reason}_\nOleh: ${w.moderator} | ${tgl}`;
    }).join("\n\n");
    await interaction.reply({embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle(`📋 Daftar Peringatan — Halaman ${halaman}`)
      .setDescription(desc).setFooter({text:`Total: ${warns.length} peringatan | Hal ${halaman}/${Math.ceil(warns.length/perHal)}`})],ephemeral:true});
  }
};

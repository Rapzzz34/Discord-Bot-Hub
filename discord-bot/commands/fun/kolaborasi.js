const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const fs = require("fs"), path = require("path");
const KDATA = path.join(__dirname,"../../data/kolaborasi.json");
function loadK(){try{return JSON.parse(fs.readFileSync(KDATA,"utf8"));}catch{return{projects:[]};}}
function saveK(d){fs.writeFileSync(KDATA,JSON.stringify(d,null,2));}
module.exports={
  data:new SlashCommandBuilder().setName("kolaborasi").setDescription("🤝 Buat atau lihat proyek kolaborasi member!")
    .addSubcommand(s=>s.setName("buat").setDescription("Buat proyek kolaborasi baru")
      .addStringOption(o=>o.setName("nama").setDescription("Nama proyek").setRequired(true))
      .addStringOption(o=>o.setName("deskripsi").setDescription("Deskripsi proyek").setRequired(true)))
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat proyek yang sedang open"))
    .addSubcommand(s=>s.setName("gabung").setDescription("Gabung ke proyek")
      .addIntegerOption(o=>o.setName("id").setDescription("ID proyek").setRequired(true))),
  async execute(interaction){
    const sub=interaction.options.getSubcommand();
    const uid=interaction.user.id;
    let data=loadK();
    if(sub==="buat"){
      const nama=interaction.options.getString("nama");
      const desc=interaction.options.getString("deskripsi");
      const id=Date.now();
      data.projects.push({id,nama,desc,owner:uid,ownerName:interaction.user.username,members:[uid],ts:Date.now(),aktif:true});
      saveK(data);
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0x2ecc71).setTitle("🤝 Proyek Dibuat!")
        .setDescription(`**${nama}**\n_${desc}_\n\nID: \`${id}\`\nPemilik: ${interaction.user.username}\n\nGunakan \`/kolaborasi gabung id:${id}\` untuk ajak orang bergabung!`)]});
    }
    if(sub==="lihat"){
      const open=data.projects.filter(p=>p.aktif).slice(-10);
      if(!open.length) return interaction.reply({content:"📭 Belum ada proyek kolaborasi.",ephemeral:true});
      const desc=open.map(p=>`**[${p.id}]** ${p.nama}\n_${p.desc}_\nAnggota: ${p.members.length} orang`).join("\n\n");
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0x3498db).setTitle("🤝 Proyek Kolaborasi Aktif").setDescription(desc)]});
    }
    if(sub==="gabung"){
      const id=interaction.options.getInteger("id");
      const proj=data.projects.find(p=>p.id===id);
      if(!proj) return interaction.reply({content:"❌ Proyek tidak ditemukan!",ephemeral:true});
      if(proj.members.includes(uid)) return interaction.reply({content:"❌ Sudah bergabung!",ephemeral:true});
      proj.members.push(uid);saveK(data);
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("✅ Bergabung ke Proyek!")
        .setDescription(`Kamu bergabung ke **${proj.nama}**!\n\nAnggota sekarang: ${proj.members.length} orang`)]});
    }
  }
};

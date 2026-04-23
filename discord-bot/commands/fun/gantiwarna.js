const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");
const WARNA_ROLE=[
  {nama:"🔴 Merah",hex:"#FF4444",harga:200},
  {nama:"🔵 Biru",hex:"#4466FF",harga:200},
  {nama:"🟢 Hijau",hex:"#44FF66",harga:200},
  {nama:"🟡 Kuning",hex:"#FFDD44",harga:200},
  {nama:"🟣 Ungu",hex:"#AA44FF",harga:250},
  {nama:"🩷 Pink",hex:"#FF69B4",harga:250},
  {nama:"🩵 Biru Muda",hex:"#44DDFF",harga:250},
  {nama:"🟠 Oranye",hex:"#FF8844",harga:250},
  {nama:"⚫ Hitam Elegan",hex:"#2C2F33",harga:300},
  {nama:"⚪ Putih Bersih",hex:"#FFFFFF",harga:300},
  {nama:"✨ Emas",hex:"#FFD700",harga:500},
  {nama:"💎 Diamond Blue",hex:"#00BFFF",harga:500},
];
module.exports={
  data:new SlashCommandBuilder().setName("gantiwarna").setDescription("🎨 Ganti warna nama kamu di server (beli dengan koin)!")
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat daftar warna yang tersedia"))
    .addSubcommand(s=>s.setName("beli").setDescription("Beli warna nama")
      .addIntegerOption(o=>o.setName("nomor").setDescription("Nomor warna dari daftar").setRequired(true).setMinValue(1).setMaxValue(12)))
    .addSubcommand(s=>s.setName("reset").setDescription("Reset warna nama ke default (gratis)")),
  async execute(interaction){
    const sub=interaction.options.getSubcommand();
    const uid=interaction.user.id;
    if(sub==="lihat"){
      const desc=WARNA_ROLE.map((w,i)=>`**${i+1}.** ${w.nama} — **${w.harga} koin**`).join("\n");
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0xe91e63).setTitle("🎨 Daftar Warna Nama").setDescription(desc).setFooter({text:"Gunakan /gantiwarna beli nomor:X untuk membeli!"})]});
    }
    if(sub==="beli"){
      const no=interaction.options.getInteger("nomor")-1;
      const pilihan=WARNA_ROLE[no];
      if(!pilihan) return interaction.reply({content:"❌ Nomor tidak valid!",ephemeral:true});
      let econ={};try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
      if(!econ[uid])econ[uid]={coins:0};
      if((econ[uid].coins||0)<pilihan.harga) return interaction.reply({content:`❌ Butuh **${pilihan.harga} koin**! Kamu punya ${econ[uid].coins||0}.`,ephemeral:true});
      try{
        const member = await interaction.guild.members.fetch(uid);

        // Cari/buat role warna baru
        let role = interaction.guild.roles.cache.find(r => r.name === `Warna:${pilihan.hex}`);
        if (!role) {
          role = await interaction.guild.roles.create({ name:`Warna:${pilihan.hex}`, color:pilihan.hex, reason:"Warna nama member" });
        }

        // Ganti semua role warna sekaligus (atomik — tidak ada celah warna lama masih aktif)
        const rolesKecualiWarnaLama = member.roles.cache.filter(r => !r.name.startsWith("Warna:"));
        await member.roles.set([...rolesKecualiWarnaLama.keys(), role.id]);

        econ[uid].coins -= pilihan.harga;
        fs.writeFileSync(EDATA, JSON.stringify(econ, null, 2));

        return interaction.reply({ embeds:[new EmbedBuilder()
          .setColor(parseInt(pilihan.hex.replace("#",""), 16))
          .setTitle("✅ Warna Nama Diubah!")
          .setDescription(`Nama kamu sekarang berwarna **${pilihan.nama}**!\n\n💸 -${pilihan.harga} koin | Saldo: ${econ[uid].coins.toLocaleString()}`)
        ], flags: 64 });
      } catch(e) { return interaction.reply({ content:`❌ Bot tidak punya permission untuk kelola role! (${e.message})`, flags: 64 }); }
    }
    if(sub==="reset"){
      try{
        const member=await interaction.guild.members.fetch(uid);
        const oldRoles=member.roles.cache.filter(r=>r.name.startsWith("Warna:"));
        for(const[,r]of oldRoles)await member.roles.remove(r).catch(()=>{});
        return interaction.reply({content:"✅ Warna nama direset ke default!",ephemeral:true});
      }catch{return interaction.reply({content:"❌ Gagal reset warna.",ephemeral:true});}
    }
  }
};

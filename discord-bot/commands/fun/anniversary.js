const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/economy.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("anniversary")
    .setDescription("🎂 Lihat sudah berapa lama kamu di server ini!")
    .addUserOption(o=>o.setName("user").setDescription("User yang mau dicek (default: kamu)")),

  async execute(interaction) {
    const target = interaction.options.getMember("user") || interaction.member;
    const join   = target.joinedAt;
    if (!join) return interaction.reply({ content:"❌ Tidak bisa ambil tanggal join!", ephemeral:true });

    const now     = Date.now();
    const diff    = now - join.getTime();
    const hari    = Math.floor(diff/86400000);
    const bulan   = Math.floor(hari/30);
    const tahun   = Math.floor(hari/365);
    const sisa    = hari % 365;

    let milestone = "";
    if (hari >= 365*3) milestone = "🏆 **VETERAN SEJATI** — 3+ tahun!";
    else if (hari >= 365*2) milestone = "💎 **MEMBER LAMA** — 2+ tahun!";
    else if (hari >= 365)   milestone = "🎖️ **ANGGOTA SETAHUN** — 1+ tahun!";
    else if (hari >= 180)   milestone = "🥇 **MEMBER SENIOR** — 6 bulan!";
    else if (hari >= 30)    milestone = "🥈 **MEMBER AKTIF** — 1+ bulan!";
    else milestone = "🌱 **MEMBER BARU** — kurang dari sebulan";

    // Bonus koin untuk ulang tahun di server (anniversari tahunan)
    const joinDay  = join.getDate(), joinMonth = join.getMonth()+1;
    const nowDay   = new Date().getDate(), nowMonth = new Date().getMonth()+1;
    let bonusText  = "";
    if (joinDay===nowDay && joinMonth===nowMonth && tahun>0) {
      let econ={}; try{econ=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
      const key = `anni_${target.user.id}_${new Date().getFullYear()}`;
      if (!econ[key]) {
        econ[key] = true;
        if(!econ[target.user.id])econ[target.user.id]={coins:0};
        const bonus = tahun * 100;
        econ[target.user.id].coins=(econ[target.user.id].coins||0)+bonus;
        fs.writeFileSync(DATA,JSON.stringify(econ,null,2));
        bonusText = `\n\n🎉 **SELAMAT ANNIVERSARY!** Bonus **+${bonus} koin**! 🎂`;
      }
    }

    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle(`🎂 Server Anniversary — ${target.user.username}`)
      .setDescription(`${milestone}\n\n📅 Join: <t:${Math.floor(join.getTime()/1000)}:D>\n⏰ Sudah di server: **${tahun>0?tahun+" tahun ":""}${bulan%12>0?bulan%12+" bulan ":""}${sisa>0?sisa%30+" hari":""||hari+" hari"}** (${hari} hari total)${bonusText}`)
      .setThumbnail(target.user.displayAvatarURL())] });
  },
};

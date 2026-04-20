const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const KOTA_MAP = {
  "Jakarta":"Jakarta","Surabaya":"Surabaya","Bandung":"Bandung","Medan":"Medan",
  "Semarang":"Semarang","Makassar":"Makassar","Palembang":"Palembang","Yogyakarta":"Yogyakarta",
  "Denpasar":"Denpasar","Malang":"Malang","Bogor":"Bogor","Depok":"Depok",
  "Bekasi":"Bekasi","Tangerang":"Tangerang","Manado":"Manado","Padang":"Padang",
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName("jadwalsholat")
    .setDescription("🕌 Lihat jadwal sholat 5 waktu hari ini berdasarkan kota!")
    .addStringOption(o=>o.setName("kota").setDescription("Pilih kota").setRequired(true)
      .addChoices(...Object.keys(KOTA_MAP).map(k=>({ name:k, value:k })))),

  async execute(interaction) {
    const kota = interaction.options.getString("kota");
    await interaction.deferReply();
    try {
      const now  = new Date();
      const d    = now.getDate(), m = now.getMonth()+1, y = now.getFullYear();
      const res  = await fetch(`https://api.aladhan.com/v1/timingsByCity/${d}-${m}-${y}?city=${encodeURIComponent(kota)}&country=ID&method=20`);
      if (!res.ok) throw new Error("API Error");
      const data = await res.json();
      const t    = data.data.timings;
      const hari = now.toLocaleDateString("id-ID",{ weekday:"long",day:"numeric",month:"long",year:"numeric" });

      const embed = new EmbedBuilder().setColor(0x57f287).setTitle(`🕌 Jadwal Sholat — ${kota}`)
        .setDescription(`📅 ${hari}`)
        .addFields(
          { name:"🌅 Subuh",   value:`**${t.Fajr}**`,    inline:true },
          { name:"☀️ Dzuhur",  value:`**${t.Dhuhr}**`,   inline:true },
          { name:"🌤️ Ashar",  value:`**${t.Asr}**`,      inline:true },
          { name:"🌆 Maghrib", value:`**${t.Maghrib}**`, inline:true },
          { name:"🌙 Isya",    value:`**${t.Isha}**`,    inline:true },
          { name:"🌄 Imsak",   value:`**${t.Imsak}**`,  inline:true },
        ).setFooter({ text:"Data dari aladhan.com | Waktu dalam WIB/WITA/WIT sesuai kota" });
      await interaction.editReply({ embeds:[embed] });
    } catch {
      await interaction.editReply({ content:"❌ Gagal ambil jadwal sholat, coba lagi!" });
    }
  },
};

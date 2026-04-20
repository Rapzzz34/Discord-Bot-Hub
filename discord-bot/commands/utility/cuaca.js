const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("cuaca")
    .setDescription("🌤️ Lihat cuaca kota manapun sekarang!")
    .addStringOption(o=>o.setName("kota").setDescription("Nama kota (contoh: Jakarta, Surabaya, Bali)").setRequired(true)),

  async execute(interaction) {
    const kota = interaction.options.getString("kota");
    await interaction.deferReply();
    try {
      const res  = await fetch(`https://wttr.in/${encodeURIComponent(kota)}?format=j1`);
      if (!res.ok) throw new Error("Kota tidak ditemukan");
      const data = await res.json();
      const cur  = data.current_condition[0];
      const area = data.nearest_area[0];
      const namaKota = area.areaName[0].value;
      const negara   = area.country[0].value;
      const suhu     = cur.temp_C;
      const feels    = cur.FeelsLikeC;
      const humid    = cur.humidity;
      const desc     = cur.weatherDesc[0].value;
      const wind     = cur.windspeedKmph;
      const vis      = cur.visibility;

      const icon = parseInt(suhu)>=35?"🌡️":parseInt(suhu)>=25?"☀️":parseInt(suhu)>=15?"⛅":"🌧️";
      const embed = new EmbedBuilder().setColor(0x5865f2).setTitle(`${icon} Cuaca di ${namaKota}, ${negara}`)
        .addFields(
          { name:"🌡️ Suhu",         value:`**${suhu}°C** (terasa ${feels}°C)`,  inline:true },
          { name:"💧 Kelembaban",   value:`**${humid}%**`,                         inline:true },
          { name:"💨 Angin",        value:`**${wind} km/h**`,                     inline:true },
          { name:"👁️ Visibilitas", value:`**${vis} km**`,                          inline:true },
          { name:"🌤️ Kondisi",     value:`**${desc}**`,                           inline:true },
        ).setFooter({ text:"Data dari wttr.in" }).setTimestamp();
      await interaction.editReply({ embeds:[embed] });
    } catch(e) {
      await interaction.editReply({ content:`❌ Kota "${kota}" tidak ditemukan atau API error. Coba nama kota dalam bahasa Inggris!` });
    }
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const MATA_UANG = ["USD","EUR","SGD","JPY","MYR","GBP","AUD","CNY","KRW","SAR"];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kurs")
    .setDescription("💱 Cek kurs mata uang ke IDR (Rupiah) real-time!")
    .addStringOption(o=>o.setName("dari").setDescription("Mata uang asal").setRequired(true)
      .addChoices(...MATA_UANG.map(m=>({ name:m, value:m }))))
    .addNumberOption(o=>o.setName("jumlah").setDescription("Jumlah yang mau dikonversi (default: 1)").setMinValue(0.01)),

  async execute(interaction) {
    const dari   = interaction.options.getString("dari");
    const jumlah = interaction.options.getNumber("jumlah") || 1;
    await interaction.deferReply();
    try {
      const res  = await fetch(`https://api.frankfurter.app/latest?from=${dari}&to=IDR`);
      if (!res.ok) throw new Error("API Error");
      const data = await res.json();
      const rate = data.rates.IDR;
      const hasil = (rate * jumlah).toLocaleString("id-ID", { maximumFractionDigits:0 });
      const rateStr = rate.toLocaleString("id-ID", { maximumFractionDigits:0 });

      // Juga ambil semua mata uang ke IDR sekaligus
      const allRes = await fetch(`https://api.frankfurter.app/latest?from=IDR&to=${MATA_UANG.filter(m=>m!=="IDR").join(",")}`);
      let allField = "";
      if (allRes.ok) {
        const allData = await allRes.json();
        allField = Object.entries(allData.rates).slice(0,6).map(([k,v])=>`1 IDR = ${v.toFixed(4)} ${k}`).join("\n");
      }

      const embed = new EmbedBuilder().setColor(0x57f287).setTitle(`💱 Kurs ${dari} → IDR`)
        .addFields(
          { name:`${jumlah} ${dari}`, value:`**Rp ${hasil}**`, inline:true },
          { name:`1 ${dari}`,         value:`Rp ${rateStr}`,   inline:true },
        )
        .setFooter({ text:"Data dari frankfurter.app (European Central Bank)" }).setTimestamp();
      if (allField) embed.addFields({ name:"📊 Kurs lain ke IDR", value:allField });
      await interaction.editReply({ embeds:[embed] });
    } catch {
      await interaction.editReply({ content:"❌ Gagal ambil data kurs, coba lagi!" });
    }
  },
};

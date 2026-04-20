const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

function safeEval(expr) {
  const cleaned = expr.replace(/[^0-9+\-*/().%\s^]/g,"").trim();
  if (!cleaned) throw new Error("Ekspresi kosong");
  // Ganti ^ jadi ** untuk pangkat
  const js = cleaned.replace(/\^/g,"**");
  // Eval sederhana - hanya angka dan operator
  if (!/^[\d+\-*/().%\s**]+$/.test(js)) throw new Error("Karakter tidak valid");
  const result = Function('"use strict"; return (' + js + ')')();
  if (!isFinite(result)) throw new Error("Hasil tidak valid (infinity/NaN)");
  return result;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kalkulator")
    .setDescription("🔢 Hitung ekspresi matematika!")
    .addStringOption(o => o.setName("ekspresi").setDescription("Contoh: 2+3*4, (10^2)/4, 150*0.1").setRequired(true)),

  async execute(interaction) {
    const expr = interaction.options.getString("ekspresi");
    try {
      const result = safeEval(expr);
      const formatted = Number.isInteger(result) ? result.toLocaleString() : result.toFixed(6).replace(/\.?0+$/,"");
      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🔢 Kalkulator")
        .addFields(
          { name:"📝 Ekspresi", value:`\`${expr}\``, inline:false },
          { name:"✅ Hasil",    value:`**${formatted}**`, inline:false },
        ).setFooter({ text:"Operator: + - * / % ^ (pangkat) | Contoh: (2+3)*4^2" })] });
    } catch(e) {
      await interaction.reply({ content:`❌ Error: ${e.message}\n\nContoh valid: \`2+3\`, \`10*5/2\`, \`(2+3)^2\``, ephemeral:true });
    }
  },
};

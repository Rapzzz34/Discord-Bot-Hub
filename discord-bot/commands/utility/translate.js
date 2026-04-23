const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

const BAHASA = ["Indonesia","Inggris","Jepang","Korea","Arab","Mandarin","Spanyol","Prancis","Jerman","Belanda","Italia","Portugis","Rusia","Hindi","Thailand","Vietnam","Melayu","Jawa","Sunda"];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("translate")
    .setDescription("🌍 Terjemahkan teks ke bahasa apapun!")
    .addStringOption(o => o.setName("teks").setDescription("Teks yang mau diterjemahkan").setRequired(true))
    .addStringOption(o => o.setName("ke").setDescription("Bahasa tujuan").setRequired(true)
      .addChoices(...BAHASA.map(b => ({ name:b, value:b }))))
    .addStringOption(o => o.setName("dari").setDescription("Bahasa asal (opsional — auto-detect)")),

  async execute(interaction) {
    const teks = interaction.options.getString("teks");
    const ke   = interaction.options.getString("ke");
    const dari = interaction.options.getString("dari") || "auto-detect";
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Terjemahkan teks berikut dari bahasa ${dari} ke bahasa ${ke}. Hanya balas dengan hasil terjemahan saja, tanpa penjelasan tambahan.\n\nTeks: ${teks}` }],
        max_completion_tokens:500,
      });
      const hasil = res.choices[0]?.message?.content || "Gagal menerjemahkan";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🌍 Hasil Terjemahan")
        .addFields(
          { name:`📝 Teks Asli ${dari!=="auto-detect"?`(${dari})`:""}`, value:teks.slice(0,500) },
          { name:`🔄 Terjemahan (${ke})`, value:hasil.slice(0,500) },
        ).setFooter({ text:"Powered by Rapp AI" })] });
    } catch(e) {
      await interaction.editReply({ content:"❌ Gagal menerjemahkan, coba lagi!" });
    }
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("analisanama")
    .setDescription("🔤 AI analisa arti namamu + prediksi kepribadian (gaya fun)!")
    .addStringOption(o=>o.setName("nama").setDescription("Nama yang mau dianalisa").setRequired(true)),

  async execute(interaction) {
    const nama = interaction.options.getString("nama");
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Analisa nama "${nama}" dengan gaya fun dan kreatif dalam bahasa Indonesia. Sertakan:\n1. Arti/etimologi nama (bisa kreatif kalau nama unik)\n2. Kepribadian berdasarkan huruf nama (pakai MBTI-style tapi freestyle)\n3. Kekuatan & kelemahan si pemilik nama\n4. Zodiak/elemen yang cocok\n5. Fun fact atau kutipan untuk nama ini\n\nTulis dengan gaya santai dan sedikit humor!` }],
        max_completion_tokens:400,
      });
      const hasil = res.choices[0]?.message?.content || "Nama yang misterius~";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle(`🔤 Analisa Nama: "${nama}"`)
        .setDescription(hasil).setFooter({ text:"Fun only — bukan astrologi serius! | Rapp AI" })] });
    } catch {
      await interaction.editReply({ content:"❌ Gagal analisa, coba lagi!" });
    }
  },
};

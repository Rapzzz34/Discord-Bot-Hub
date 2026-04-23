const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("prediksi")
    .setDescription("🔮 AI 'prediksi' masa depanmu secara absurd dan lucu!")
    .addStringOption(o=>o.setName("aspek").setDescription("Aspek kehidupan yang mau diprediksi")
      .addChoices(
        { name:"💕 Asmara",    value:"kehidupan asmara dan percintaan" },
        { name:"💼 Karir",     value:"karir dan pekerjaan" },
        { name:"💰 Finansial", value:"keuangan dan finansial" },
        { name:"🏥 Kesehatan", value:"kesehatan" },
        { name:"🌟 Nasib",     value:"nasib dan keberuntungan umum" },
        { name:"🎮 Gaming",    value:"kehidupan gaming" },
      )),

  async execute(interaction) {
    const aspek = interaction.options.getString("aspek") || "nasib dan keberuntungan umum";
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Buat prediksi masa depan yang absurd, lucu, dan dramatis untuk ${interaction.user.username} mengenai "${aspek}". Tulis seolah-olah kamu peramal sakti yang benar-benar serius tapi isinya ridiculous. 3-4 paragraf, bahasa Indonesia gaul, sertakan detail random yang spesifik dan konyol. Akhiri dengan 'ramalan' yang sangat tidak terduga.` }],
        max_completion_tokens:400,
      });
      const hasil = res.choices[0]?.message?.content || "Masa depanmu... tidak terbaca 😶";
      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle(`🔮 Prediksi Masa Depan ${interaction.user.username}`)
        .setDescription(hasil).setFooter({ text:"⚠️ 100% tidak akurat, 200% menghibur | Rapp AI Oracle" })] });
    } catch {
      await interaction.editReply({ content:"❌ Crystal ball lagi retak, coba lagi!" });
    }
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

const BINTANG = ["Aries ♈","Taurus ♉","Gemini ♊","Cancer ♋","Leo ♌","Virgo ♍","Libra ♎","Scorpio ♏","Sagitarius ♐","Capricorn ♑","Aquarius ♒","Pisces ♓"];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ramalan")
    .setDescription("🔮 Ramalan bintang hari ini dari AI!")
    .addStringOption(o=>o.setName("bintang").setDescription("Pilih bintang kamu").setRequired(true)
      .addChoices(...BINTANG.map(b=>({ name:b, value:b })))),

  async execute(interaction) {
    const bintang = interaction.options.getString("bintang");
    const hari    = new Date().toLocaleDateString("id-ID",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Buat ramalan bintang lucu dan menghibur dalam bahasa Indonesia gaul untuk bintang ${bintang} pada ${hari}. Ramalan harus mencakup: (1) Umum/energi hari ini, (2) Cinta & hubungan, (3) Karir/belajar, (4) Saran hari ini. Buat ramalan yang menghibur, sedikit dramatis, tapi tetap positif. Jangan terlalu serius.` }],
        max_completion_tokens:350,
      });
      const ramalan = res.choices[0]?.message?.content||"Bintang-bintang lagi berkabut, ramalan nggak jelas 🌫️";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle(`🔮 Ramalan ${bintang}`)
        .setDescription(ramalan).setFooter({text:`${hari} | Dibuat oleh Rapp AI — hanya hiburan ya!`})] });
    } catch(e) {
      await interaction.editReply({ content:"❌ Bintang-bintang lagi error, coba lagi! 🌟" });
    }
  },
};

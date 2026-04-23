const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("gombal")
    .setDescription("💘 AI bikin gombal super cringe buat gebetanmu!")
    .addStringOption(o=>o.setName("nama").setDescription("Nama gebetan kamu (opsional)")),

  async execute(interaction) {
    const nama = interaction.options.getString("nama")||"kamu";
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Buat 3 gombal lucu, cringe, tapi manis dalam bahasa Indonesia gaul buat seseorang bernama "${nama}". Gombal harus kreatif, unik, dan bikin senyum. Format: nomor + gombalnya.` }],
        max_completion_tokens:250,
      });
      const gombal = res.choices[0]?.message?.content||"Hmm AI nggak bisa gombal hari ini 🙈";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0xff6b9d).setTitle(`💘 Gombal untuk ${nama}`)
        .setDescription(gombal).setFooter({text:"Dipersembahkan oleh Rapp AI 💕 | Semoga berhasil!"})] });
    } catch(e) {
      await interaction.editReply({ content:"❌ AI lagi galau, nggak bisa gombal 💔" });
    }
  },
};

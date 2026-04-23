const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("puisi")
    .setDescription("🌹 AI bikin puisi spesial untukmu atau seseorang!")
    .addStringOption(o=>o.setName("untuk").setDescription("Untuk siapa puisinya? (nama/username)").setRequired(true))
    .addStringOption(o=>o.setName("tema").setDescription("Tema puisi (contoh: persahabatan, rindu, semangat)"))
    .addStringOption(o=>o.setName("gaya").setDescription("Gaya puisi")
      .addChoices(
        { name:"🎭 Romantis",    value:"romantis" },
        { name:"💔 Melankolis",  value:"melankolis" },
        { name:"🔥 Penuh semangat", value:"semangat" },
        { name:"😂 Lucu/Satir", value:"lucu" },
        { name:"🌙 Deep/Gelap", value:"deep" },
      )),

  async execute(interaction) {
    const untuk = interaction.options.getString("untuk");
    const tema  = interaction.options.getString("tema") || "kehidupan";
    const gaya  = interaction.options.getString("gaya") || "romantis";
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Buat puisi ${gaya} dalam bahasa Indonesia untuk "${untuk}" dengan tema "${tema}". Buat yang indah, mengalir, dengan metafora yang kuat. 4-6 bait, tiap bait 4 baris. Tambahkan judul yang puitis.` }],
        max_completion_tokens:400,
      });
      const puisi = res.choices[0]?.message?.content || "Kata-kata tak cukup untuk menggambarkannya...";
      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0xff6b9d).setTitle(`🌹 Puisi untuk ${untuk}`)
        .setDescription(puisi).setFooter({ text:`Tema: ${tema} | Gaya: ${gaya} | Dibuat oleh Rapp AI` })] });
    } catch {
      await interaction.editReply({ content:"❌ Inspirasi AI lagi macet, coba lagi!" });
    }
  },
};

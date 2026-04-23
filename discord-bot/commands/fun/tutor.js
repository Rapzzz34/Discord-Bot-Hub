const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tutor")
    .setDescription("📚 Tanya soal pelajaran ke AI — dijelasin step by step!")
    .addStringOption(o => o.setName("soal").setDescription("Soal atau topik yang mau dipelajari").setRequired(true))
    .addStringOption(o => o.setName("mapel").setDescription("Mata pelajaran").setRequired(false)
      .addChoices(
        { name:"Matematika",   value:"Matematika" },
        { name:"Fisika",       value:"Fisika" },
        { name:"Kimia",        value:"Kimia" },
        { name:"Biologi",      value:"Biologi" },
        { name:"Bahasa Inggris",value:"Bahasa Inggris" },
        { name:"Sejarah",      value:"Sejarah" },
        { name:"Ekonomi",      value:"Ekonomi" },
        { name:"Pemrograman",  value:"Pemrograman/Coding" },
        { name:"Umum/Lainnya", value:"Umum" },
      )),

  async execute(interaction) {
    const soal  = interaction.options.getString("soal");
    const mapel = interaction.options.getString("mapel") || "Umum";
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Kamu adalah tutor ${mapel} yang sabar dan jelas. Jelaskan atau kerjakan soal berikut step by step dalam bahasa Indonesia yang mudah dipahami pelajar Indonesia. Gunakan contoh yang relevan. Kalau ada rumus, tuliskan dengan jelas.\n\nSoal/Topik: ${soal}` }],
        max_completion_tokens:700,
      });
      const jawab = res.choices[0]?.message?.content || "Aduh aku bingung jelasinnya 😅";
      // Split kalau terlalu panjang
      const chunks = jawab.match(/[\s\S]{1,4000}/g) || [jawab];
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle(`📚 Tutor ${mapel}`)
        .setDescription(chunks[0]).setFooter({ text:"Powered by Rapp AI Tutor" })] });
      for (let i=1; i<chunks.length; i++) {
        await interaction.followUp({ embeds:[new EmbedBuilder().setColor(0x5865f2).setDescription(chunks[i])] });
      }
    } catch(e) {
      await interaction.editReply({ content:"❌ AI lagi nggak bisa jelasin sekarang, coba lagi!" });
    }
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey:  process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

const GENRE = ["horror","romance","komedi","petualangan","misteri","fiksi ilmiah","dongeng","thriller"];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("cerita")
    .setDescription("📖 AI bikin cerita pendek untukmu!")
    .addStringOption(o => o.setName("tema").setDescription("Tema cerita (opsional, misal: 'hantu di sekolah', 'astronot nyasar')"))
    .addStringOption(o => o.setName("genre")
      .setDescription("Genre cerita")
      .addChoices(
        { name: "Horror 👻",         value: "horror" },
        { name: "Romance 💕",         value: "romance" },
        { name: "Komedi 😂",          value: "komedi" },
        { name: "Petualangan 🗺️",    value: "petualangan" },
        { name: "Misteri 🔍",         value: "misteri" },
        { name: "Fiksi Ilmiah 🚀",   value: "fiksi ilmiah" },
        { name: "Dongeng 🏰",        value: "dongeng" },
        { name: "Random 🎲",         value: "random" },
      )
    ),

  async execute(interaction) {
    const tema  = interaction.options.getString("tema") || "bebas";
    let   genre = interaction.options.getString("genre") || "random";
    if (genre === "random") genre = GENRE[Math.floor(Math.random() * GENRE.length)];

    await interaction.deferReply();

    const prompt = `Buat cerita pendek dalam bahasa Indonesia yang seru dan menghibur.
Genre: ${genre}
Tema/setting: ${tema === "bebas" ? "bebas, sesuaikan dengan genre" : tema}
Panjang: sekitar 200-250 kata.
Buat judulnya juga.
Format: **JUDUL**\n\n(isi cerita)`;

    try {
      const res = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_completion_tokens: 600,
      });

      const cerita = res.choices[0]?.message?.content || "Waduh AI lagi bingung bikin cerita 😅";

      await interaction.editReply({
        embeds: [new EmbedBuilder()
          .setColor(genre === "horror" ? 0x2c2c2c : genre === "romance" ? 0xff6b9d : genre === "komedi" ? 0xfee75c : 0x5865f2)
          .setTitle(`📖 Cerita ${genre.charAt(0).toUpperCase() + genre.slice(1)}`)
          .setDescription(cerita)
          .setFooter({ text: `Dibuat oleh Rapp AI • Tema: ${tema}` })],
      });
    } catch (e) {
      console.error("Cerita error:", e.message);
      await interaction.editReply({ content: "❌ AI lagi nge-lag, coba lagi nanti!" });
    }
  },
};

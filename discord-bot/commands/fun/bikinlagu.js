const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

const GENRE = ["Pop","Rock","Dangdut","R&B/Soul","Hip-Hop","Indie","Jazz","Ballad","EDM","Keroncong"];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bikinlagu")
    .setDescription("🎵 AI bikin lirik lagu untukmu!")
    .addStringOption(o => o.setName("tema").setDescription("Tema lagu (contoh: patah hati, semangat kerja, persahabatan)").setRequired(true))
    .addStringOption(o => o.setName("genre").setDescription("Genre musik").setRequired(false)
      .addChoices(...GENRE.map(g => ({ name:g, value:g }))))
    .addStringOption(o => o.setName("nama").setDescription("Nama lagu (opsional — AI yang tentukan kalau kosong)")),

  async execute(interaction) {
    const tema  = interaction.options.getString("tema");
    const genre = interaction.options.getString("genre") || GENRE[Math.floor(Math.random()*GENRE.length)];
    const nama  = interaction.options.getString("nama") || null;
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Buat lirik lagu ${genre} dalam bahasa Indonesia dengan tema "${tema}".${nama?` Judul lagu: "${nama}".`:" Buat judul yang catchy juga."}\n\nStruktur: Verse 1, Chorus, Verse 2, Chorus, Bridge, Chorus terakhir.\nGaya penulisan sesuai genre ${genre}. Buat yang emosional dan mengena.` }],
        max_completion_tokens:700,
      });
      const lirik = res.choices[0]?.message?.content || "AI lagi nggak mood nulis lagu 😅";
      const chunks = lirik.match(/[\s\S]{1,4000}/g) || [lirik];
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle(`🎵 Lirik Lagu ${genre}`)
        .setDescription(chunks[0]).setFooter({ text:`Tema: ${tema} | Dibuat oleh Rapp AI` })] });
      for (let i=1; i<chunks.length; i++) {
        await interaction.followUp({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setDescription(chunks[i])] });
      }
    } catch(e) {
      await interaction.editReply({ content:"❌ AI lagi nggak inspirasi, coba lagi!" });
    }
  },
};

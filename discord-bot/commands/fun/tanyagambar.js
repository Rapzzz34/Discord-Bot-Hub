const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey:  process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tanyagambar")
    .setDescription("🖼️ Kirim gambar dan tanya apa aja ke AI!")
    .addAttachmentOption(o => o.setName("gambar").setDescription("Upload gambarmu di sini").setRequired(true))
    .addStringOption(o => o.setName("pertanyaan").setDescription("Mau nanya apa tentang gambar ini?").setRequired(false)),

  async execute(interaction) {
    const gambar     = interaction.options.getAttachment("gambar");
    const pertanyaan = interaction.options.getString("pertanyaan") || "Jelaskan apa yang ada di gambar ini dalam bahasa Indonesia!";

    // Cek apakah file adalah gambar
    if (!gambar.contentType?.startsWith("image/"))
      return interaction.reply({ content: "❌ File yang diupload harus berupa gambar (jpg, png, gif, webp)!", ephemeral: true });

    await interaction.deferReply();

    try {
      const res = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: [
              { type: "image_url", image_url: { url: gambar.url } },
              { type: "text",      text: `${pertanyaan}\n\nJawab dalam bahasa Indonesia yang santai dan mudah dipahami.` },
            ],
          },
        ],
        max_completion_tokens: 512,
      });

      const jawaban = res.choices[0]?.message?.content || "Hmm, aku nggak bisa lihat gambarnya dengan jelas 😅";

      await interaction.editReply({
        embeds: [new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle("🖼️ Analisa Gambar AI")
          .setThumbnail(gambar.url)
          .addFields(
            { name: "❓ Pertanyaan", value: pertanyaan },
            { name: "🤖 Jawaban Rapp", value: jawaban },
          )
          .setFooter({ text: "🤖 Rapp AI Vision" })],
      });
    } catch (e) {
      console.error("TanyaGambar error:", e.message);
      await interaction.editReply({ content: "❌ AI nggak bisa baca gambarnya sekarang, coba lagi nanti!" });
    }
  },
};

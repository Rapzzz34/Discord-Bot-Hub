const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("curhat")
    .setDescription("💙 Curhat ke Rapp AI! Cerita masalahmu, dapat saran dan validasi")
    .addStringOption(o=>o.setName("cerita").setDescription("Ceritain apa yang lagi kamu rasain atau alamin").setRequired(true))
    .addStringOption(o=>o.setName("mau").setDescription("Kamu mau apa dari Rapp?")
      .addChoices(
        { name:"💬 Cuma mau didengarkan", value:"dengar" },
        { name:"💡 Minta saran",          value:"saran" },
        { name:"🤗 Validasi perasaan",    value:"validasi" },
        { name:"😂 Ceriain aja",          value:"ceria" },
      )),

  async execute(interaction) {
    const cerita = interaction.options.getString("cerita");
    const mau    = interaction.options.getString("mau") || "saran";
    await interaction.deferReply({ ephemeral:true });
    try {
      const instruksi = {
        dengar:  "Dengarkan curhatannya dengan empati. Jangan kasih saran. Cukup validasi perasaan dan buat dia merasa didengar.",
        saran:   "Dengarkan, validasi perasaannya, lalu kasih saran praktis yang bijak tapi tetap hangat.",
        validasi:"Fokus pada validasi emosi. Buat dia merasa perasaannya wajar dan normal. Jangan judging.",
        ceria:   "Sambil tetap empati, coba angkat mood-nya dengan sedikit humor positif dan kata-kata semangat.",
      }[mau];
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"system", content:`Kamu adalah Rapp, teman curhat yang empatik dan bijak. Bicara bahasa Indonesia gaul yang hangat. ${instruksi}` },
          { role:"user", content:cerita }],
        max_completion_tokens:500,
      });
      const balas = res.choices[0]?.message?.content || "Aduh aku bingung mau ngomong apa, tapi aku dengerin kok 💙";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("💙 Rapp dengerin kamu~")
        .setDescription(balas).setFooter({ text:"Rapp AI selalu ada buat kamu 💙 | Privat — hanya kamu yang bisa lihat ini" })] });
    } catch {
      await interaction.editReply({ content:"❌ Rapp lagi nggak bisa dengerin sekarang, coba lagi ya!" });
    }
  },
};

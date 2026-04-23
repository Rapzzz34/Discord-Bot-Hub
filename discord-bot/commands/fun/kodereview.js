const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kodereview")
    .setDescription("💻 AI review dan perbaiki kode programmu!")
    .addStringOption(o => o.setName("bahasa").setDescription("Bahasa pemrograman").setRequired(true)
      .addChoices(
        { name:"Python",     value:"Python" },
        { name:"JavaScript", value:"JavaScript" },
        { name:"TypeScript", value:"TypeScript" },
        { name:"Java",       value:"Java" },
        { name:"C++",        value:"C++" },
        { name:"C#",         value:"C#" },
        { name:"PHP",        value:"PHP" },
        { name:"Go",         value:"Go" },
        { name:"Rust",       value:"Rust" },
        { name:"Lainnya",    value:"Lainnya" },
      ))
    .addStringOption(o => o.setName("kode").setDescription("Paste kodenya di sini (max 1500 karakter)").setRequired(true))
    .addStringOption(o => o.setName("masalah").setDescription("Apa masalah/error yang kamu alami? (opsional)")),

  async execute(interaction) {
    const bahasa  = interaction.options.getString("bahasa");
    const kode    = interaction.options.getString("kode").slice(0, 1500);
    const masalah = interaction.options.getString("masalah") || "Review kode secara umum";
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Kamu adalah senior developer yang review kode ${bahasa}. Analisa kode berikut:\n\nMasalah/Konteks: ${masalah}\n\n\`\`\`${bahasa.toLowerCase()}\n${kode}\n\`\`\`\n\nBerikan:\n1. Ringkasan masalah yang ditemukan\n2. Saran perbaikan spesifik\n3. Versi kode yang sudah diperbaiki (kalau ada bug)\n\nGunakan bahasa Indonesia yang jelas. Kalau kodenya sudah bagus, puji dulu baru kasih saran improvement.` }],
        max_completion_tokens:800,
      });
      const review  = res.choices[0]?.message?.content || "AI nggak bisa review sekarang 😅";
      const chunks  = review.match(/[\s\S]{1,4000}/g) || [review];
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle(`💻 Code Review — ${bahasa}`)
        .setDescription(chunks[0]).setFooter({ text:"Powered by Rapp AI Dev" })] });
      for (let i=1; i<chunks.length; i++) {
        await interaction.followUp({ embeds:[new EmbedBuilder().setColor(0x5865f2).setDescription(chunks[i])] });
      }
    } catch(e) {
      await interaction.editReply({ content:"❌ AI nggak bisa review sekarang, coba lagi!" });
    }
  },
};

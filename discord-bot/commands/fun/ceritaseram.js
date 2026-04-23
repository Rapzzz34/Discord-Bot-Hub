const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ceritaseram")
    .setDescription("👻 AI ceritain horror pendek yang bikin merinding!")
    .addStringOption(o=>o.setName("tema").setDescription("Tema horror (kosongkan = random)"))
    .addStringOption(o=>o.setName("setting").setDescription("Setting cerita")
      .addChoices(
        { name:"🏚️ Rumah Tua",        value:"rumah tua angker" },
        { name:"🌲 Hutan Malam",       value:"hutan gelap di malam hari" },
        { name:"🏫 Sekolah Kosong",    value:"sekolah yang kosong di malam hari" },
        { name:"🏥 Rumah Sakit",       value:"rumah sakit tua" },
        { name:"🛣️ Jalan Sepi",        value:"jalan raya sepi di tengah malam" },
        { name:"📱 Dunia Digital",     value:"internet dan teknologi" },
      )),

  async execute(interaction) {
    const tema    = interaction.options.getString("tema") || "horror psikologis";
    const setting = interaction.options.getString("setting") || "tempat gelap dan sepi";
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Tulis cerita horror pendek (4-6 paragraf) dalam bahasa Indonesia dengan setting "${setting}" dan tema "${tema}". Buat yang menegangkan, punya twist akhir, dan benar-benar bikin merinding. Gunakan deskripsi yang vivid dan atmosfer yang mencekam. Jangan terlalu gore, lebih ke psychological horror.` }],
        max_completion_tokens:600,
      });
      const cerita = res.choices[0]?.message?.content || "Malam itu terasa berbeda...";
      const chunks = cerita.match(/[\s\S]{1,4000}/g)||[cerita];
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0x2f3136).setTitle(`👻 Cerita Seram — ${setting}`)
        .setDescription(chunks[0]).setFooter({ text:"⚠️ Bacanya jangan sendirian ya! | Rapp AI Horror" })] });
      for(let i=1;i<chunks.length;i++) await interaction.followUp({ embeds:[new EmbedBuilder().setColor(0x2f3136).setDescription(chunks[i])] });
    } catch {
      await interaction.editReply({ content:"❌ AI terlalu takut buat nulis! Coba lagi." });
    }
  },
};

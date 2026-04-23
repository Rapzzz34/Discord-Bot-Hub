const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("jokes")
    .setDescription("😂 Minta AI bikin jokes/punchline lucu!")
    .addStringOption(o=>o.setName("tipe").setDescription("Tipe jokes")
      .addChoices(
        { name:"😂 Jokes Random",      value:"random dan lucu" },
        { name:"👨 Dad Jokes",          value:"dad jokes yang cringe tapi lucu" },
        { name:"🖤 Dark Humor",         value:"dark humor (tapi tidak menyinggung)" },
        { name:"🤓 Nerd Jokes",         value:"jokes tentang teknologi dan coding" },
        { name:"😬 Cringe Jokes",       value:"jokes cringe parah yang malah jadi lucu" },
        { name:"🇮🇩 Jokes Lokal",      value:"jokes budaya dan kondisi Indonesia" },
      ))
    .addStringOption(o=>o.setName("topik").setDescription("Topik jokes (opsional — contoh: kucing, sekolah, kerja)")),

  async execute(interaction) {
    const tipe  = interaction.options.getString("tipe") || "random dan lucu";
    const topik = interaction.options.getString("topik") || "";
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Buat 3 jokes ${tipe}${topik?` tentang "${topik}"`:""}. Dalam bahasa Indonesia. Format: nomor, setup, lalu punchline di baris baru (bisa pakai "..." atau "Jawab:"). Pastikan benar-benar lucu dan fresh, tidak klise!` }],
        max_completion_tokens:350,
      });
      const jokes = res.choices[0]?.message?.content || "Aku nggak lucu hari ini 😅";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle(`😂 Jokes — ${tipe}`)
        .setDescription(jokes).setFooter({ text:"Rapp AI Comedy Club 🎭" })] });
    } catch {
      await interaction.editReply({ content:"❌ Inspirasi jokes kosong, coba lagi!" });
    }
  },
};

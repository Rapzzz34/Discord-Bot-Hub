const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("daredare")
    .setDescription("😈 Tantang seseorang dengan dare dari AI! Harus dilakukan di Discord")
    .addUserOption(o=>o.setName("target").setDescription("Siapa yang mau di-dare?").setRequired(true))
    .addStringOption(o=>o.setName("level").setDescription("Level dare")
      .addChoices(
        { name:"😊 Ringan (aman)",   value:"ringan, aman, dan lucu" },
        { name:"😅 Sedang",          value:"sedang, agak awkward tapi masih aman" },
        { name:"😬 Berani",          value:"berani dan bikin malu tapi tidak vulgar" },
      )),

  async execute(interaction) {
    const target = interaction.options.getUser("target");
    const level  = interaction.options.getString("level") || "ringan, aman, dan lucu";
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Buat 1 dare yang ${level} untuk Discord server. Dare harus bisa dilakukan di chat Discord (bukan irl). Contoh: kirim pesan aneh, ganti nickname, kirim voice message nyanyi, dll. Kreatif, spesifik, dan lucu. Tuliskan dare-nya saja dalam 1-2 kalimat.` }],
        max_completion_tokens:100,
      });
      const dare = res.choices[0]?.message?.content || "Ganti nickname kamu jadi 'aku kalah dare' selama 10 menit!";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("😈 DARE!")
        .setDescription(`<@${target.id}>, kamu di-dare oleh <@${interaction.user.id}>:\n\n**${dare}**\n\nBerani nggak? 😈`)
        .setFooter({ text:`Level: ${level} | Powered by Rapp AI` })] });
    } catch {
      await interaction.editReply({ content:"❌ AI kehabisan ide dare, coba lagi!" });
    }
  },
};

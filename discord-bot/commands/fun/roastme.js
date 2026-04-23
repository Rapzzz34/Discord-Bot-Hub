const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("roastme")
    .setDescription("🔥 Minta AI roast kamu habis-habisan! (bercanda ya 😂)")
    .addUserOption(o=>o.setName("target").setDescription("Roast orang lain (opsional)")),

  async execute(interaction) {
    const target = interaction.options.getUser("target")||interaction.user;
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Buat roast lucu dan satir dalam bahasa Indonesia gaul untuk user Discord bernama "${target.username}". Roast-nya harus bercanda, tidak kasar secara personal, dan tidak menyinggung SARA. Panjang sekitar 3-4 kalimat yang mengocok perut. Gunakan humor yang cerdas dan playful.` }],
        max_completion_tokens:200,
      });
      const roast = res.choices[0]?.message?.content||"Aduh AI bingung mau ngeroast kamu 😅";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0xff4500).setTitle(`🔥 ROASTED: ${target.username}`)
        .setDescription(roast).setThumbnail(target.displayAvatarURL())
        .setFooter({text:"Ini cuma bercanda ya! 😂 | /roastme"})] });
    } catch(e) {
      await interaction.editReply({ content:"❌ AI lagi mellow, nggak mau ngeroast sekarang 😅" });
    }
  },
};

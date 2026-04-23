const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("visimisi")
    .setDescription("🎯 AI buatkan visi-misi hidupmu berdasarkan username dan profil Discord!")
    .addUserOption(o=>o.setName("user").setDescription("User yang mau dibuatkan visi-misi (default: kamu)")),

  async execute(interaction) {
    const target = interaction.options.getUser("user") || interaction.user;
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Buat visi-misi hidup yang absurd tapi motivatif untuk seseorang dengan username Discord "${target.username}". Berdasarkan vibes dari username-nya, buat:\n\n🌟 VISI (1 paragraf epik)\n🎯 MISI (5 poin actionable tapi absurd)\n💪 TAGLINE HIDUP (1 kalimat memorable)\n\nGaya penulisan: serius seperti proposal bisnis tapi isinya relatable dan lucu. Bahasa Indonesia gaul!` }],
        max_completion_tokens:400,
      });
      const hasil = res.choices[0]?.message?.content || "Visi: Jadi yang terbaik. Misi: Coba aja dulu.";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle(`🎯 Visi-Misi Hidup: ${target.username}`)
        .setDescription(hasil).setThumbnail(target.displayAvatarURL())
        .setFooter({ text:"Rapp AI Life Coach 💼" })] });
    } catch {
      await interaction.editReply({ content:"❌ AI lagi krisis eksistensial, coba lagi!" });
    }
  },
};

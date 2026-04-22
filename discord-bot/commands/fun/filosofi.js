const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
module.exports={
  data:new SlashCommandBuilder().setName("filosofi").setDescription("🧘 Dapat kutipan filosofi random + penjelasan bahasa gaul Indonesia!"),
  async execute(interaction){
    await interaction.deferReply();
    const ai=new OpenAI({baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY});
    try {
      const res=await ai.chat.completions.create({model:"openai/gpt-4o-mini",messages:[
        {role:"system",content:"Kamu penerjemah filosofi yang asyik. Berikan kutipan filsuf terkenal (dalam bahasa aslinya dan terjemahan), lalu jelaskan maknanya dalam bahasa Indonesia gaul yang relatable buat anak muda."},
        {role:"user",content:"Kasih satu kutipan filosofi yang menarik dan relevan buat anak muda zaman sekarang. Format: Kutipan → Siapa → Terjemahan → Penjelasan gaul (2-3 kalimat)"}
      ],max_tokens:350});
      await interaction.editReply({embeds:[new EmbedBuilder().setColor(0x2c3e50).setTitle("🧘 Filosofi Hari Ini")
        .setDescription(res.choices[0].message.content).setFooter({text:"Mari berpikir lebih dalam~ 🌙"})]});
    } catch {
      await interaction.editReply("❌ AI tidak bisa diakses saat ini.");
    }
  }
};

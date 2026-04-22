const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
module.exports={
  data:new SlashCommandBuilder().setName("resep").setDescription("🍳 Sebutkan bahan-bahan yang ada, AI suggestkan resep masakan!")
    .addStringOption(o=>o.setName("bahan").setDescription("Bahan-bahan yang kamu punya (pisahkan dengan koma)").setRequired(true)),
  async execute(interaction){
    await interaction.deferReply();
    const bahan=interaction.options.getString("bahan");
    const ai=new OpenAI({baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY});
    try {
      const res=await ai.chat.completions.create({model:"openai/gpt-4o-mini",messages:[
        {role:"system",content:"Kamu chef kreatif yang bisa bikin resep dari bahan seadanya. Jawab dalam bahasa Indonesia yang mudah dipahami."},
        {role:"user",content:`Bahan yang ada: ${bahan}\n\nSarankan 1-2 resep masakan yang bisa dibuat dari bahan ini! Sertakan bahan tambahan minimal yang mungkin dibutuhkan, langkah memasak singkat, dan tips!`}
      ],max_tokens:500});
      await interaction.editReply({embeds:[new EmbedBuilder().setColor(0xe67e22).setTitle("🍳 Ide Resep dari Bahanmu!")
        .setDescription(res.choices[0].message.content).setFooter({text:`Bahan: ${bahan}`})]});
    } catch {
      await interaction.editReply("❌ AI tidak bisa diakses saat ini.");
    }
  }
};

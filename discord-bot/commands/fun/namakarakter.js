const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
module.exports={
  data:new SlashCommandBuilder().setName("namakarakter").setDescription("⚔️ Generate nama karakter RPG/anime unik sesuai kepribadianmu!")
    .addStringOption(o=>o.setName("kepribadian").setDescription("Deskripsikan kepribadianmu (3-5 kata)").setRequired(true))
    .addStringOption(o=>o.setName("genre").setDescription("Genre karakter").setRequired(false)
      .addChoices({name:"⚔️ RPG Fantasy",value:"rpg"},{name:"🌸 Anime Sekolah",value:"anime"},{name:"🔫 Sci-Fi",value:"scifi"},{name:"🐱 Isekai",value:"isekai"})),
  async execute(interaction){
    await interaction.deferReply();
    const kepribadian=interaction.options.getString("kepribadian");
    const genre=interaction.options.getString("genre")||"rpg";
    const ai=new OpenAI({baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY});
    const genreMap={rpg:"RPG Fantasy medieval",anime:"anime sekolah Jepang",scifi:"Sci-Fi futuristik",isekai:"Isekai (dunia lain)"};
    try {
      const res=await ai.chat.completions.create({model:"openai/gpt-4o-mini",messages:[
        {role:"system",content:"Kamu kreator karakter kreatif yang bisa bikin karakter seru berdasarkan kepribadian seseorang."},
        {role:"user",content:`Kepribadian: ${kepribadian}\nGenre: ${genreMap[genre]}\n\nBuat 3 opsi nama karakter unik beserta: nama lengkap, kelas/job, senjata andalan, dan kemampuan spesial! Bahasa Indonesia yang fun!`}
      ],max_tokens:400});
      await interaction.editReply({embeds:[new EmbedBuilder().setColor(0xe74c3c).setTitle(`⚔️ Karakter ${genreMap[genre]} kamu!`)
        .setDescription(res.choices[0].message.content).setFooter({text:`Kepribadian: ${kepribadian}`})]});
    } catch {
      await interaction.editReply("❌ AI tidak bisa diakses saat ini.");
    }
  }
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
module.exports={
  data:new SlashCommandBuilder().setName("cekvibe").setDescription("🔮 AI analisa vibe kamu dari 5 pesan terakhir di channel ini!"),
  async execute(interaction){
    await interaction.deferReply();
    const messages=await interaction.channel.messages.fetch({limit:20});
    const userMessages=messages.filter(m=>m.author.id===interaction.user.id&&!m.author.bot).first(5);
    if(userMessages.length<2) return interaction.editReply("❌ Kamu kurang ngetik! Chat dulu minimal 2 pesan di channel ini.");
    const msgList=userMessages.map(m=>`"${m.content}"`).join("\n");
    const ai=new OpenAI({baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY});
    try {
      const res=await ai.chat.completions.create({model:"openai/gpt-4o-mini",messages:[
        {role:"system",content:"Kamu analis vibe yang lucu dan jeli. Analisa gaya bicara seseorang dari pesan mereka dan berikan kesimpulan vibe yang fun, kreatif, dan relatable. Gunakan bahasa gaul Indonesia."},
        {role:"user",content:`Ini pesan-pesan dari ${interaction.user.username}:\n${msgList}\n\nAnalisa vibemu! Sertakan: Vibe utama, Kepribadian yang keliatan, Rating kerennya 1-10, dan satu saran lucu!`}
      ],max_tokens:300});
      await interaction.editReply({embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle(`🔮 Vibe Check — ${interaction.user.username}`)
        .setDescription(res.choices[0].message.content).setThumbnail(interaction.user.displayAvatarURL()).setFooter({text:"Analisa berdasarkan 5 pesan terakhir"})]});
    } catch {
      await interaction.editReply("❌ AI tidak bisa diakses saat ini.");
    }
  }
};

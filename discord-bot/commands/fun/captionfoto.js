const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
module.exports={
  data:new SlashCommandBuilder().setName("captionfoto").setDescription("📸 AI buatkan caption aesthetic untuk foto kamu!")
    .addStringOption(o=>o.setName("deskripsi").setDescription("Deskripsikan fotomu (apa yang ada di foto)").setRequired(true))
    .addStringOption(o=>o.setName("vibe").setDescription("Vibe yang diinginkan").setRequired(false)
      .addChoices({name:"✨ Aesthetic",value:"aesthetic"},{name:"😂 Lucu/Funny",value:"funny"},{name:"💪 Motivasi",value:"motivasi"},{name:"🌙 Galau",value:"galau"})),
  async execute(interaction){
    await interaction.deferReply();
    const desc=interaction.options.getString("deskripsi");
    const vibe=interaction.options.getString("vibe")||"aesthetic";
    const ai=new OpenAI({baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY});
    const vibeMap={aesthetic:"estetis, indah, dan cocok untuk Instagram/sosmed",funny:"lucu dan bikin ketawa, pake bahasa gaul Indonesia",motivasi:"motivasi dan inspiratif, membangkitkan semangat",galau:"sedikit galau tapi puitis, cocok buat caption melankolis"};
    try {
      const res=await ai.chat.completions.create({model:"openai/gpt-4o-mini",messages:[
        {role:"system",content:"Kamu ahli bikin caption foto untuk sosmed Indonesia. Buat caption yang menarik, relevan, dan sesuai vibe. Sertakan 3-5 hashtag."},
        {role:"user",content:`Foto: "${desc}"\nVibe: ${vibeMap[vibe]}\n\nBuatkan 3 variasi caption!`}
      ],max_tokens:400});
      const caption=res.choices[0].message.content;
      await interaction.editReply({embeds:[new EmbedBuilder().setColor(0xe91e63).setTitle(`📸 Caption ${vibe.charAt(0).toUpperCase()+vibe.slice(1)}`)
        .setDescription(caption).setFooter({text:`Foto: "${desc.slice(0,50)}..."`})]});
    } catch {
      await interaction.editReply("❌ AI tidak bisa diakses saat ini.");
    }
  }
};

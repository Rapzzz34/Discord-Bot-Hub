const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
module.exports={
  data:new SlashCommandBuilder().setName("suratkinta").setDescription("💌 AI tulis surat cinta untuk seseorang di server!")
    .addUserOption(o=>o.setName("target").setDescription("Untuk siapa surat cintanya?").setRequired(true))
    .addStringOption(o=>o.setName("gaya").setDescription("Gaya surat").setRequired(false)
      .addChoices({name:"💕 Romantis",value:"romantis"},{name:"😂 Lucu",value:"lucu"},{name:"🎭 Lebay",value:"lebay"},{name:"📖 Puitis",value:"puitis"})),
  async execute(interaction){
    await interaction.deferReply();
    const target=interaction.options.getUser("target");
    const gaya=interaction.options.getString("gaya")||"romantis";
    if(target.bot) return interaction.editReply("❌ Tidak bisa kirim surat ke bot!");
    const ai=new OpenAI({baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY});
    const gayaMap={romantis:"romantis dan tulus dari hati",lucu:"lucu dan menggemaskan dengan plesetan",lebay:"sangat lebay dan mendramatisir",puitis:"sangat puitis dengan majas dan metafora"};
    try {
      const res=await ai.chat.completions.create({model:"openai/gpt-4o-mini",messages:[
        {role:"system",content:"Kamu penulis surat cinta kreatif dalam bahasa Indonesia. Buat surat yang sesuai gaya dan menyentuh hati."},
        {role:"user",content:`Tulis surat cinta ${gayaMap[gaya]} untuk seseorang bernama **${target.username}** dari **${interaction.user.username}**. Surat tidak terlalu panjang, tapi berkesan!`}
      ],max_tokens:400});
      await interaction.editReply({embeds:[new EmbedBuilder().setColor(0xff69b4).setTitle(`💌 Surat Cinta untuk ${target.username}`)
        .setDescription(res.choices[0].message.content).setFooter({text:`Dari: ${interaction.user.username} 💕`})]});
    } catch {
      await interaction.editReply("❌ AI tidak bisa diakses saat ini.");
    }
  }
};

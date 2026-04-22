const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const ZODIAK=[
  {nama:"Aries",symbol:"♈",tanggal:"21 Mar – 19 Apr"},{nama:"Taurus",symbol:"♉",tanggal:"20 Apr – 20 Mei"},
  {nama:"Gemini",symbol:"♊",tanggal:"21 Mei – 20 Jun"},{nama:"Cancer",symbol:"♋",tanggal:"21 Jun – 22 Jul"},
  {nama:"Leo",symbol:"♌",tanggal:"23 Jul – 22 Agu"},{nama:"Virgo",symbol:"♍",tanggal:"23 Agu – 22 Sep"},
  {nama:"Libra",symbol:"♎",tanggal:"23 Sep – 22 Okt"},{nama:"Scorpio",symbol:"♏",tanggal:"23 Okt – 21 Nov"},
  {nama:"Sagitarius",symbol:"♐",tanggal:"22 Nov – 21 Des"},{nama:"Capricorn",symbol:"♑",tanggal:"22 Des – 19 Jan"},
  {nama:"Aquarius",symbol:"♒",tanggal:"20 Jan – 18 Feb"},{nama:"Pisces",symbol:"♓",tanggal:"19 Feb – 20 Mar"},
];
module.exports={
  data:new SlashCommandBuilder().setName("zodiak").setDescription("🌟 Cek ramalan zodiak harianmu!")
    .addStringOption(o=>o.setName("tanda").setDescription("Zodiak kamu").setRequired(true)
      .addChoices(...ZODIAK.map(z=>({name:`${z.symbol} ${z.nama} (${z.tanggal})`,value:z.nama})))),
  async execute(interaction){
    await interaction.deferReply();
    const tanda=interaction.options.getString("tanda");
    const z=ZODIAK.find(x=>x.nama===tanda);
    const ai=new OpenAI({baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY});
    const tanggal=new Date().toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
    try {
      const res=await ai.chat.completions.create({model:"openai/gpt-4o-mini",messages:[
        {role:"system",content:"Kamu astrolog seru yang bikin ramalan zodiak harian dalam bahasa Indonesia gaul. Ramalan harus spesifik, fun, dan relatable. Jangan terlalu serius."},
        {role:"user",content:`Buat ramalan zodiak untuk **${tanda}** hari ${tanggal}. Meliputi: ❤️ Cinta, 💼 Karir/Sekolah, 💰 Finansial, 🍀 Keberuntungan hari ini. Sertakan angka keberuntungan dan warna keberuntungan!`}
      ],max_tokens:400});
      await interaction.editReply({embeds:[new EmbedBuilder().setColor(0x9b59b6)
        .setTitle(`${z?.symbol||"🌟"} Ramalan ${tanda} — ${tanggal}`)
        .setDescription(res.choices[0].message.content)
        .setFooter({text:"Just for fun! Jangan terlalu serius 😄"})]});
    } catch {
      await interaction.editReply("❌ AI tidak bisa diakses saat ini.");
    }
  }
};

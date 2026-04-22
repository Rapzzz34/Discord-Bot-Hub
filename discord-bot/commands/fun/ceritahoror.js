const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
module.exports={
  data:new SlashCommandBuilder().setName("ceritahoror").setDescription("👻 AI generate cerita horor pendek berdasarkan lokasi/nama yang kamu kasih!")
    .addStringOption(o=>o.setName("lokasi").setDescription("Lokasi cerita (contoh: rumah tua, hutan, sekolah)").setRequired(true))
    .addStringOption(o=>o.setName("nama").setDescription("Nama karakter utama (opsional, default nama kamu)").setRequired(false)),
  async execute(interaction){
    await interaction.deferReply();
    const lokasi=interaction.options.getString("lokasi");
    const nama=interaction.options.getString("nama")||interaction.user.username;
    const ai=new OpenAI({baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY});
    try {
      const res=await ai.chat.completions.create({model:"openai/gpt-4o-mini",messages:[
        {role:"system",content:"Kamu penulis cerita horor Indonesia yang ahli. Buat cerita yang menegangkan, atmosferik, dan berakhir dengan twist yang mengejutkan. Gunakan elemen budaya Indonesia (pocong, kuntilanak, dll) jika relevan."},
        {role:"user",content:`Buat cerita horor pendek (3-4 paragraf) dengan:\n- Lokasi: ${lokasi}\n- Karakter utama: ${nama}\n- Harus ada twist di akhir!\nGunakan bahasa Indonesia yang hidup dan menegangkan!`}
      ],max_tokens:500});
      await interaction.editReply({embeds:[new EmbedBuilder().setColor(0x2c3e50).setTitle(`👻 Cerita Horor — ${lokasi.toUpperCase()}`)
        .setDescription(res.choices[0].message.content).setFooter({text:"⚠️ Matikan lampu sebelum baca... jika berani"})]});
    } catch {
      await interaction.editReply("❌ AI tidak bisa diakses saat ini.");
    }
  }
};

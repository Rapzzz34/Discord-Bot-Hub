const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("caption")
    .setDescription("📸 AI bikin caption Instagram/sosmed dari fotomu!")
    .addAttachmentOption(o => o.setName("foto").setDescription("Upload fotonya").setRequired(true))
    .addStringOption(o => o.setName("vibe").setDescription("Vibe caption yang diinginkan")
      .addChoices(
        { name:"😂 Lucu & Relatable",    value:"lucu dan relatable" },
        { name:"💭 Deep & Aesthetic",    value:"deep dan aesthetic" },
        { name:"🔥 Hype & Energik",      value:"hype dan penuh semangat" },
        { name:"💕 Manis & Heartwarming",value:"manis dan heartwarming" },
        { name:"😎 Cool & Singkat",      value:"cool dan singkat" },
      )),

  async execute(interaction) {
    const foto = interaction.options.getAttachment("foto");
    const vibe = interaction.options.getString("vibe") || "lucu dan relatable";
    if (!foto.contentType?.startsWith("image/"))
      return interaction.reply({ content:"❌ Upload gambar/foto ya!", ephemeral:true });
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:[
          { type:"image_url", image_url:{ url:foto.url } },
          { type:"text", text:`Lihat foto ini dan buat 3 pilihan caption Instagram dalam bahasa Indonesia dengan vibe "${vibe}". Sertakan emoji yang relevan dan 5 hashtag per caption. Format: nomor, caption, lalu hashtag di baris baru.` },
        ] }],
        max_completion_tokens:400,
      });
      const captions = res.choices[0]?.message?.content || "AI bingung bikin caption 😅";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0xff6b9d).setTitle("📸 Caption Sosmed")
        .setThumbnail(foto.url).setDescription(captions)
        .setFooter({ text:`Vibe: ${vibe} | Rapp AI Caption Generator` })] });
    } catch(e) {
      await interaction.editReply({ content:"❌ Gagal generate caption, coba lagi!" });
    }
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("usernameai")
    .setDescription("✨ AI suggest 5 username keren berdasarkan kepribadianmu!")
    .addStringOption(o=>o.setName("deskripsi").setDescription("Deskripsikan dirimu atau vibes yang kamu mau (contoh: aesthetic, gaming, dark)").setRequired(true))
    .addStringOption(o=>o.setName("gaya").setDescription("Gaya username")
      .addChoices(
        { name:"🎮 Gamer",          value:"gamer yang keren dan intimidating" },
        { name:"🌸 Aesthetic",      value:"aesthetic dan kawaii" },
        { name:"🖤 Dark/Edgy",      value:"dark, edgy, dan mysterious" },
        { name:"😂 Lucu/Random",    value:"random dan lucu" },
        { name:"💼 Professional",   value:"professional dan clean" },
        { name:"🌟 Epik/Fantasy",   value:"epik seperti karakter fantasy" },
      )),

  async execute(interaction) {
    const deskripsi = interaction.options.getString("deskripsi");
    const gaya      = interaction.options.getString("gaya") || "keren dan unik";
    await interaction.deferReply({ ephemeral:true });
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Suggest 5 username Discord yang ${gaya} untuk orang dengan deskripsi: "${deskripsi}". Setiap username harus:\n- Pendek dan memorable (4-15 karakter)\n- Unik dan belum umum\n- Boleh pakai angka, underscore, atau titik\n\nFormat: nomor, username, lalu penjelasan singkat kenapa keren. Bahasa Indonesia.` }],
        max_completion_tokens:300,
      });
      const hasil = res.choices[0]?.message?.content || "coba: cooluser123, xXuser, _username_";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle("✨ Saran Username dari AI")
        .setDescription(hasil).setFooter({ text:"Privat — hanya kamu yang lihat | Rapp AI" })] });
    } catch {
      await interaction.editReply({ content:"❌ AI kehabisan kreativitas, coba lagi!" });
    }
  },
};

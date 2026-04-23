const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("karakterrpg")
    .setDescription("⚔️ AI bikinkan karakter RPG untukmu berdasarkan username!")
    .addUserOption(o=>o.setName("user").setDescription("User yang mau dibuatin karakter (default: kamu)")),

  async execute(interaction) {
    const target = interaction.options.getUser("user") || interaction.user;
    await interaction.deferReply();
    try {
      const res = await openai.chat.completions.create({
        model:"gpt-4o-mini",
        messages:[{ role:"user", content:`Buat karakter RPG untuk "${target.username}" berdasarkan vibe dari username-nya. Sertakan dalam bahasa Indonesia:\n\n⚔️ Nama Karakter (epik)\n🏹 Kelas/Job (unik)\n⭐ Ras (fantasy)\n💪 Stats (HP/ATK/DEF/SPEED/MAGIC/LUCK dari 1-100)\n📖 Backstory singkat (2-3 kalimat dramatis)\n🔥 Skill Signature (nama dan efek keren)\n💬 Kutipan ikonik karakter\n\nBuat se-kreatif dan se-epic mungkin!` }],
        max_completion_tokens:400,
      });
      const karakter = res.choices[0]?.message?.content || "Karakter terlalu misterius untuk diungkap...";
      await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0xf1c40f).setTitle(`⚔️ Karakter RPG: ${target.username}`)
        .setThumbnail(target.displayAvatarURL()).setDescription(karakter)
        .setFooter({ text:"Rapp AI RPG Character Generator" })] });
    } catch {
      await interaction.editReply({ content:"❌ Dungeon master lagi offline, coba lagi!" });
    }
  },
};

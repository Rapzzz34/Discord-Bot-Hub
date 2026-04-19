const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const ANSWERS = [
  { text: "Pasti iya! 🎯",              color: 0x57f287 },
  { text: "Sudah jelas banget! ✅",       color: 0x57f287 },
  { text: "Kayaknya sih iya 🤔",          color: 0x57f287 },
  { text: "Kalau menurutku, iya 👍",      color: 0x57f287 },
  { text: "Kemungkinan besar iya 🙂",     color: 0x57f287 },
  { text: "Tanda-tandanya bagus nih! ✨", color: 0x57f287 },
  { text: "Mungkin iya, mungkin nggak 😐", color: 0xfee75c },
  { text: "Belum bisa dipastikan... 🌫️", color: 0xfee75c },
  { text: "Tanya lagi nanti ya 🔄",       color: 0xfee75c },
  { text: "Fokus dulu, baru tanya 🧐",    color: 0xfee75c },
  { text: "Hmm, nggak keliatan jelas 😶", color: 0xfee75c },
  { text: "Kayaknya nggak deh 😅",        color: 0xed4245 },
  { text: "Nggak, gitu deh 😬",           color: 0xed4245 },
  { text: "Kemungkinan besar nggak 😔",   color: 0xed4245 },
  { text: "Sudah pasti NGGAK! ❌",        color: 0xed4245 },
  { text: "Jangan harap! 💀",             color: 0xed4245 },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("8ball")
    .setDescription("🎱 Tanya bola ajaib!")
    .addStringOption(o => o.setName("pertanyaan").setDescription("Apa yang mau kamu tanya?").setRequired(true)),

  async execute(interaction) {
    const q   = interaction.options.getString("pertanyaan");
    const ans = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(ans.color)
          .setTitle("🎱 Magic 8-Ball")
          .addFields(
            { name: "❓ Pertanyaan", value: q },
            { name: "🔮 Jawaban", value: `**${ans.text}**` }
          )
          .setFooter({ text: `Ditanya oleh ${interaction.user.username}` }),
      ],
    });
  },
};

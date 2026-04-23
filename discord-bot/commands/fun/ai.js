const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const OpenAI = require("openai");

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey:  process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

// Simpan riwayat percakapan per user (max 10 pesan terakhir)
const history = new Map();

const SYSTEM_PROMPT = `Kamu adalah Rapp, asisten AI yang ramah dan seru untuk server Discord bernama "With Friends". 
Kamu berbicara bahasa Indonesia gaul yang santai, seperti teman sendiri. 
Kamu bisa bantu menjawab pertanyaan, ngobrol santai, bikin jokes, dll.
Jawab dengan singkat dan to the point — jangan terlalu panjang kecuali memang diperlukan.
Jangan pernah bilang kamu adalah ChatGPT, GPT, atau AI dari OpenAI. Kamu adalah Rapp.`;

function getHistory(userId) {
  if (!history.has(userId)) history.set(userId, []);
  return history.get(userId);
}

function trimHistory(msgs) {
  // Simpan max 10 pesan terakhir (5 bolak-balik)
  if (msgs.length > 10) msgs.splice(0, msgs.length - 10);
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ai")
    .setDescription("🤖 Ngobrol sama AI!")
    .addStringOption(o =>
      o.setName("pesan").setDescription("Apa yang mau kamu tanyain atau omongin?").setRequired(true)
    )
    .addBooleanOption(o =>
      o.setName("reset").setDescription("Reset riwayat percakapan kamu")
    ),

  async execute(interaction) {
    const pesan = interaction.options.getString("pesan");
    const reset = interaction.options.getBoolean("reset");

    if (reset) {
      history.delete(interaction.user.id);
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xfee75c).setDescription("🔄 Riwayat percakapan kamu sudah direset!")],
        ephemeral: true,
      });
    }

    await interaction.deferReply();

    const msgs = getHistory(interaction.user.id);
    msgs.push({ role: "user", content: pesan });
    trimHistory(msgs);

    try {
      const res = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...msgs,
        ],
        max_completion_tokens: 512,
      });

      const balasan = res.choices[0]?.message?.content || "Hmm, aku bingung gimana jawabnya 😅";
      msgs.push({ role: "assistant", content: balasan });

      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setAuthor({ name: `${interaction.user.username} bertanya:`, iconURL: interaction.user.displayAvatarURL() })
            .setDescription(`> ${pesan}\n\n${balasan}`)
            .setFooter({ text: "🤖 Rapp AI • /ai reset untuk hapus riwayat" }),
        ],
      });
    } catch (e) {
      console.error("AI error:", e.message);
      await interaction.editReply({ content: "❌ AI lagi ngantuk, coba lagi nanti ya!" });
    }
  },
};

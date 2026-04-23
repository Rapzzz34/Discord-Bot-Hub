const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

module.exports = {
  data: new SlashCommandBuilder()
    .setName("motivasi")
    .setDescription("🌟 Atur kata motivasi harian otomatis (admin)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s => s.setName("setup").setDescription("Setup channel motivasi harian")
      .addChannelOption(o => o.setName("channel").setDescription("Channel untuk kirim motivasi").setRequired(true))
      .addIntegerOption(o => o.setName("jam").setDescription("Jam pengiriman (0-23)").setMinValue(0).setMaxValue(23)))
    .addSubcommand(s => s.setName("matikan").setDescription("Nonaktifkan motivasi harian"))
    .addSubcommand(s => s.setName("kirim").setDescription("Kirim motivasi sekarang (test)")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const cfg = loadConfig(interaction.guild.id);

    if (sub === "setup") {
      const ch  = interaction.options.getChannel("channel");
      const jam = interaction.options.getInteger("jam") ?? 7;
      cfg.motivasiChannelId = ch.id;
      cfg.motivasiJam       = jam;
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287)
        .setDescription(`✅ Motivasi harian diset!\n📺 Channel: ${ch}\n⏰ Jam: **${jam}:00** WIB setiap hari`)], ephemeral:true });
    }

    if (sub === "matikan") {
      cfg.motivasiChannelId = null;
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ content:"✅ Motivasi harian dinonaktifkan!", ephemeral:true });
    }

    if (sub === "kirim") {
      await interaction.deferReply({ ephemeral:true });
      await kirimMotivasi(interaction.guild, interaction.channel, openai);
      await interaction.editReply({ content:"✅ Motivasi dikirim!" });
    }
  },
};

async function kirimMotivasi(guild, ch, openai) {
  try {
    const hari = new Date().toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long"});
    const res  = await openai.chat.completions.create({
      model:"gpt-4o-mini",
      messages:[{ role:"user", content:`Buat 1 kata motivasi/inspirasi dalam bahasa Indonesia yang singkat tapi dalam dan mengena. Tambahkan juga 1 paragraf singkat penjelasannya (2-3 kalimat). Cocok untuk memulai hari ${hari}. Buat yang segar dan tidak klise.` }],
      max_completion_tokens:200,
    });
    const pesan = res.choices[0]?.message?.content || "Hari ini adalah kesempatan baru. Manfaatkan dengan sebaik-baiknya! 💪";
    await ch.send({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle(`🌟 Motivasi Hari Ini — ${hari}`)
      .setDescription(pesan).setFooter({ text:"Semangat! — Rapp AI 💪" })] });
  } catch(e) { console.error("Motivasi error:", e.message); }
}
module.exports.kirimMotivasi = kirimMotivasi;

const { SlashCommandBuilder, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder } = require("discord.js");

const activePolls = new Map();
module.exports.activePolls = activePolls;

module.exports.data = new SlashCommandBuilder()
  .setName("poll")
  .setDescription("📊 Buat voting/polling!")
  .addStringOption(o => o.setName("pertanyaan").setDescription("Apa yang mau divote?").setRequired(true))
  .addStringOption(o => o.setName("pilihan1").setDescription("Opsi 1").setRequired(true))
  .addStringOption(o => o.setName("pilihan2").setDescription("Opsi 2").setRequired(true))
  .addStringOption(o => o.setName("pilihan3").setDescription("Opsi 3 (opsional)"))
  .addStringOption(o => o.setName("pilihan4").setDescription("Opsi 4 (opsional)"))
  .addStringOption(o => o.setName("pilihan5").setDescription("Opsi 5 (opsional)"))
  .addIntegerOption(o => o.setName("durasi").setDescription("Durasi menit (default: 5)").setMinValue(1).setMaxValue(60));

module.exports.execute = async function (interaction) {
  const q       = interaction.options.getString("pertanyaan");
  const durasi  = interaction.options.getInteger("durasi") || 5;
  const options = [1,2,3,4,5]
    .map(i => interaction.options.getString(`pilihan${i}`))
    .filter(Boolean);

  const EMOJIS = ["1️⃣","2️⃣","3️⃣","4️⃣","5️⃣"];
  const pollId  = `poll_${interaction.id}`;
  const votes   = new Map();
  const counts  = options.map(() => 0);

  activePolls.set(pollId, { q, options, votes, counts, ended: false });

  const rows = [];
  const chunks = [];
  for (let i = 0; i < options.length; i += 5) chunks.push(options.slice(i, i + 5));
  for (let ci = 0; ci < chunks.length; ci++) {
    rows.push(new ActionRowBuilder().addComponents(
      chunks[ci].map((opt, j) => {
        const idx = ci * 5 + j;
        return new ButtonBuilder()
          .setCustomId(`${pollId}_${idx}`)
          .setLabel(`${opt}`)
          .setEmoji(EMOJIS[idx])
          .setStyle(ButtonStyle.Primary);
      })
    ));
  }

  const buildEmbed = (final = false) => {
    const total = counts.reduce((a, b) => a + b, 0);
    const bars  = options.map((opt, i) => {
      const pct = total > 0 ? Math.round((counts[i] / total) * 10) : 0;
      return `${EMOJIS[i]} **${opt}**\n${"█".repeat(pct)}${"░".repeat(10 - pct)} ${counts[i]} suara`;
    });
    return new EmbedBuilder()
      .setColor(final ? 0x57f287 : 0x5865f2)
      .setTitle(`📊 ${final ? "Hasil Akhir" : "POLLING"}: ${q}`)
      .setDescription(bars.join("\n\n"))
      .setFooter({ text: final ? `Polling selesai • ${total} suara total` : `⏰ Tutup dalam ${durasi} menit • Hanya 1 vote per orang!` });
  };

  await interaction.reply({ embeds: [buildEmbed()], components: rows });
  const msg = await interaction.fetchReply();

  // Auto-end after duration
  setTimeout(async () => {
    const poll = activePolls.get(pollId);
    if (!poll || poll.ended) return;
    poll.ended = true;
    activePolls.delete(pollId);
    try { await msg.edit({ embeds: [buildEmbed(true)], components: [] }); } catch {}
  }, durasi * 60_000);
};

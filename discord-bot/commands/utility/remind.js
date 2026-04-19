const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const reminders = new Map(); // userId -> { timeout, channel, pesan }

function parseDuration(str) {
  const match = str.match(/^(\d+)(d|j|m|s)$/i);
  if (!match) return null;
  const val = parseInt(match[1]);
  const unit = match[2].toLowerCase();
  const mul  = { s: 1000, m: 60_000, j: 3_600_000, d: 86_400_000 };
  return val * mul[unit];
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("remind")
    .setDescription("⏰ Set pengingat untuk dirimu sendiri")
    .addStringOption(o => o.setName("waktu").setDescription("Kapan diingatkan? Contoh: 10m, 2j, 1d").setRequired(true))
    .addStringOption(o => o.setName("pesan").setDescription("Apa yang mau diingatkan?").setRequired(true)),

  async execute(interaction) {
    const waktuStr = interaction.options.getString("waktu");
    const pesan    = interaction.options.getString("pesan");
    const ms       = parseDuration(waktuStr);

    if (!ms || ms < 5000 || ms > 7 * 86_400_000)
      return interaction.reply({
        content: "❌ Format waktu salah! Contoh: `10m`, `2j`, `1d`. Minimal 5 detik, maksimal 7 hari.",
        ephemeral: true,
      });

    const uid = interaction.user.id;
    if (reminders.has(uid)) {
      clearTimeout(reminders.get(uid).timeout);
    }

    const label = ms < 60_000 ? `${ms/1000}s` : ms < 3_600_000 ? `${ms/60_000}m` : ms < 86_400_000 ? `${ms/3_600_000}j` : `${ms/86_400_000}d`;

    const t = setTimeout(async () => {
      reminders.delete(uid);
      try {
        const ch = await interaction.client.channels.fetch(interaction.channelId);
        await ch.send({
          content: `<@${uid}>`,
          embeds: [new EmbedBuilder()
            .setColor(0xfee75c)
            .setTitle("⏰ PENGINGAT!")
            .setDescription(`${pesan}`)
            .setFooter({ text: `Kamu set pengingat ini ${label} yang lalu` })],
        });
      } catch {}
    }, ms);

    reminders.set(uid, { timeout: t, pesan });

    await interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(0x57f287)
        .setDescription(`✅ Oke! Aku akan mengingatkan kamu dalam **${waktuStr}**:\n> ${pesan}`)],
      ephemeral: true,
    });
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const DADU_EMOJI = ["", "1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣"];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("dadu")
    .setDescription("🎲 Lempar dadu!")
    .addIntegerOption((opt) =>
      opt.setName("jumlah")
        .setDescription("Berapa dadu yang dilempar? (maks 5)")
        .setRequired(false)
        .setMinValue(1)
        .setMaxValue(5)
    ),

  async execute(interaction) {
    const jumlah = interaction.options.getInteger("jumlah") || 1;
    const hasil = Array.from({ length: jumlah }, () => Math.floor(Math.random() * 6) + 1);
    const total = hasil.reduce((a, b) => a + b, 0);
    const emoji = hasil.map((n) => DADU_EMOJI[n]).join("  ");

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xff7f50)
          .setTitle("🎲 Lempar Dadu!")
          .setDescription(
            `${emoji}\n\n` +
            (jumlah > 1 ? `**Total: ${total}**` : `**Hasil: ${total}**`)
          )
          .setFooter({ text: `${jumlah} dadu • Diminta oleh ${interaction.user.tag}` }),
      ],
    });
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("coinflip")
    .setDescription("🪙 Lempar koin — Heads atau Tails?")
    .addStringOption((opt) =>
      opt.setName("pilihan")
        .setDescription("Tebak dulu sebelum lempar!")
        .setRequired(false)
        .addChoices(
          { name: "Heads (Gambar)", value: "heads" },
          { name: "Tails (Angka)", value: "tails" }
        )
    ),

  async execute(interaction) {
    const pilihan = interaction.options.getString("pilihan");
    const hasil = Math.random() < 0.5 ? "heads" : "tails";
    const menang = pilihan && pilihan === hasil;
    const label = hasil === "heads" ? "🟡 Heads (Gambar)" : "⚪ Tails (Angka)";

    let desc = `Koin dilempar... **${label}**!`;
    if (pilihan) {
      desc += menang
        ? "\n\n✅ **Tebakanmu benar!** Selamat! 🎉"
        : `\n\n❌ Kamu tebak **${pilihan === "heads" ? "Heads" : "Tails"}**, tapi hasilnya **${hasil === "heads" ? "Heads" : "Tails"}**. Lebih beruntung lain kali! 😅`;
    }

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(menang ? 0x57f287 : pilihan ? 0xed4245 : 0xfee75c)
          .setTitle("🪙 Lempar Koin!")
          .setDescription(desc)
          .setFooter({ text: `Diminta oleh ${interaction.user.tag}` }),
      ],
    });
  },
};

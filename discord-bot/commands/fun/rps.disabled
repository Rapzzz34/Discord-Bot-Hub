const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const PILIHAN = ["batu", "gunting", "kertas"];
const EMOJI   = { batu: "🪨", gunting: "✂️", kertas: "📄" };
const MENANG  = { batu: "gunting", gunting: "kertas", kertas: "batu" };

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rps")
    .setDescription("✂️ Suit lawan bot!")
    .addStringOption(o =>
      o.setName("pilihan").setDescription("Pilih senjatamu!").setRequired(true)
        .addChoices(
          { name: "🪨 Batu",    value: "batu" },
          { name: "✂️ Gunting", value: "gunting" },
          { name: "📄 Kertas",  value: "kertas" },
        )
    ),

  async execute(interaction) {
    const player = interaction.options.getString("pilihan");
    const bot    = PILIHAN[Math.floor(Math.random() * 3)];

    let result, color;
    if (player === bot)            { result = "SERI! 🤝";    color = 0xfee75c; }
    else if (MENANG[player] === bot) { result = "KAMU MENANG! 🎉"; color = 0x57f287; }
    else                           { result = "BOT MENANG! 🤖"; color = 0xed4245; }

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(color)
          .setTitle(`✂️ Rock Paper Scissors — ${result}`)
          .addFields(
            { name: `${interaction.user.username}`, value: `${EMOJI[player]} ${player}`, inline: true },
            { name: "VS",                           value: "⚔️",                          inline: true },
            { name: "Bot",                          value: `${EMOJI[bot]} ${bot}`,        inline: true },
          ),
      ],
    });
  },
};

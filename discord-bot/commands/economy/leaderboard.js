const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getLeaderboard } = require("../../utils/economy");

const MEDALS = ["🥇", "🥈", "🥉"];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("🏆 Top 10 member paling aktif/kaya!")
    .addStringOption(o =>
      o.setName("tipe").setDescription("Mau lihat apa?")
        .addChoices(
          { name: "🏆 Level (default)", value: "level" },
          { name: "💰 Koin terbanyak",  value: "coins" },
        )
    ),

  async execute(interaction) {
    const tipe  = interaction.options.getString("tipe") || "level";
    const board = getLeaderboard(tipe);
    const label = tipe === "coins" ? "💰 Koin" : "🏆 Level";

    const rows = board.map((u, i) => {
      const medal = MEDALS[i] || `**${i + 1}.**`;
      const val   = tipe === "coins" ? `${u.coins} koin` : `Level ${u.level} (${u.xp} XP)`;
      return `${medal} **${u.username || `<@${u.id}>`}** — ${val}`;
    });

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xfee75c)
          .setTitle(`🏆 Leaderboard — ${label}`)
          .setDescription(rows.join("\n") || "Belum ada data!")
          .setFooter({ text: `Server ${interaction.guild.name}` }),
      ],
    });
  },
};

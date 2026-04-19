const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getUser, xpNeeded } = require("../../utils/economy");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("saldo")
    .setDescription("💼 Cek saldo & level kamu (atau orang lain)")
    .addUserOption(o => o.setName("user").setDescription("Siapa yang mau dicek?")),

  async execute(interaction) {
    const target = interaction.options.getUser("user") || interaction.user;
    const data   = getUser(target.id);
    const needed = xpNeeded(data.level);
    const pct    = Math.floor((data.xp / needed) * 20);
    const bar    = "█".repeat(pct) + "░".repeat(20 - pct);

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle(`💼 Profil ${target.username}`)
          .setThumbnail(target.displayAvatarURL())
          .addFields(
            { name: "🏆 Level",  value: `**${data.level}**`,                               inline: true },
            { name: "💰 Koin",   value: `**${data.coins}**`,                               inline: true },
            { name: "⭐ XP",     value: `${data.xp} / ${needed}\n\`${bar}\``,            inline: false },
          )
          .setFooter({ text: "Aktif chat = dapat XP tiap pesan!" }),
      ],
    });
  },
};

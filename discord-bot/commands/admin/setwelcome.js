const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require("discord.js");
const { saveConfig, loadConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("setwelcome")
    .setDescription("⚙️ Atur channel & pesan welcome member baru")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((opt) =>
      opt.setName("channel")
        .setDescription("Pilih channel untuk pesan welcome")
        .setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName("pesan")
        .setDescription("Pesan custom (gunakan {user} untuk mention, {server} untuk nama server)")
        .setRequired(false)
    ),

  async execute(interaction) {
    const channel = interaction.options.getChannel("channel");
    const customMsg = interaction.options.getString("pesan");

    saveConfig(interaction.guildId, {
      welcomeChannelId: channel.id,
      welcomeMessage: customMsg || null,
    });

    const embed = new EmbedBuilder()
      .setColor(0x57f287)
      .setTitle("✅ Welcome Channel Diatur!")
      .addFields(
        { name: "📢 Channel", value: `${channel}`, inline: true },
        {
          name: "💬 Pesan",
          value: customMsg || "Default (embed otomatis)",
          inline: true,
        }
      )
      .addFields({
        name: "💡 Tips",
        value: "Gunakan `/testwelcome` untuk preview pesan welcome-nya!",
      })
      .setFooter({ text: `Diatur oleh ${interaction.user.tag}` });

    return interaction.reply({ embeds: [embed] });
  },
};

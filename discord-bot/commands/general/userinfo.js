const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { COLORS } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("👤 Tampilkan informasi tentang seorang member")
    .addUserOption((opt) => opt.setName("user").setDescription("User yang ingin dilihat infonya").setRequired(false)),

  async execute(interaction) {
    const target = interaction.options.getMember("user") || interaction.member;
    const user = target.user;

    const roles = target.roles.cache
      .filter((r) => r.id !== interaction.guild.id)
      .sort((a, b) => b.position - a.position)
      .map((r) => r.toString())
      .slice(0, 10)
      .join(", ") || "Tidak ada role";

    const statusMap = { online: "🟢 Online", idle: "🟡 Idle", dnd: "🔴 Do Not Disturb", offline: "⚫ Offline" };
    const status = statusMap[target.presence?.status || "offline"];

    const embed = new EmbedBuilder()
      .setColor(target.displayHexColor || COLORS.primary)
      .setTitle(`👤 Info: ${user.tag}`)
      .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
      .addFields(
        { name: "🆔 User ID", value: user.id, inline: true },
        { name: "📛 Nickname", value: target.nickname || user.username, inline: true },
        { name: "🤖 Bot?", value: user.bot ? "Ya" : "Tidak", inline: true },
        { name: "📅 Bergabung Discord", value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
        { name: "📅 Bergabung Server", value: `<t:${Math.floor(target.joinedTimestamp / 1000)}:R>`, inline: true },
        { name: "🌐 Status", value: status, inline: true },
        { name: `🏷️ Roles (${target.roles.cache.size - 1})`, value: roles },
      )
      .setFooter({ text: `Diminta oleh ${interaction.user.tag}` })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};

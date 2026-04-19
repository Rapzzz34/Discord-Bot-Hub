const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { COLORS } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("📊 Tampilkan informasi server"),

  async execute(interaction) {
    const guild = interaction.guild;
    await guild.members.fetch();

    const online = guild.members.cache.filter((m) => m.presence?.status === "online").size;
    const bots = guild.members.cache.filter((m) => m.user.bot).size;
    const humans = guild.memberCount - bots;
    const textChannels = guild.channels.cache.filter((c) => c.type === 0).size;
    const voiceChannels = guild.channels.cache.filter((c) => c.type === 2).size;

    const embed = new EmbedBuilder()
      .setColor(COLORS.primary)
      .setTitle(`📊 Info Server: ${guild.name}`)
      .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
      .addFields(
        { name: "👑 Owner", value: `<@${guild.ownerId}>`, inline: true },
        { name: "📅 Dibuat", value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
        { name: "🆔 Server ID", value: guild.id, inline: true },
        { name: "👥 Total Member", value: `${guild.memberCount}`, inline: true },
        { name: "👤 Manusia", value: `${humans}`, inline: true },
        { name: "🤖 Bot", value: `${bots}`, inline: true },
        { name: "💬 Text Channel", value: `${textChannels}`, inline: true },
        { name: "🔊 Voice Channel", value: `${voiceChannels}`, inline: true },
        { name: "🏷️ Total Role", value: `${guild.roles.cache.size}`, inline: true },
        { name: "📢 Level Boost", value: `Level ${guild.premiumTier}`, inline: true },
        { name: "💎 Boost Count", value: `${guild.premiumSubscriptionCount || 0}`, inline: true },
        { name: "😀 Emoji", value: `${guild.emojis.cache.size}`, inline: true },
      )
      .setFooter({ text: `Diminta oleh ${interaction.user.tag}` })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};

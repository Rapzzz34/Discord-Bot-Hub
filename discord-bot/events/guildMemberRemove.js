const { EmbedBuilder } = require("discord.js");
const { loadConfig } = require("../utils/config");
const { updateStats } = require("../commands/admin/statschannel");

module.exports = {
  name: "guildMemberRemove",
  async execute(member, client) {
    const config = loadConfig(member.guild.id);

    // Update stats channel real-time saat member keluar
    updateStats(member.guild, config).catch(() => {});

    const channel =
      member.guild.channels.cache.find((c) => c.name.includes("general")) ||
      member.guild.channels.cache.find((c) => c.name.includes("perkenalan"));

    if (!channel) return;

    const embed = new EmbedBuilder()
      .setColor(0xed4245)
      .setTitle("👋 Member Keluar")
      .setDescription(
        `**${member.user.tag}** telah meninggalkan server.\n\n` +
        `Sampai jumpa! 👋\n` +
        `Server sekarang memiliki **${member.guild.memberCount}** member.`
      )
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  },
};

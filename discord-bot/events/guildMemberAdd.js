const { EmbedBuilder } = require("discord.js");
const { loadConfig } = require("../utils/config");
const { updateStats } = require("../commands/admin/statschannel");

module.exports = {
  name: "guildMemberAdd",
  async execute(member, client) {
    const config = loadConfig(member.guild.id);

    // Update stats channel real-time saat member baru join
    updateStats(member.guild, config).catch(() => {});

    // Cari channel welcome — dari config atau fallback otomatis
    const welcomeChannel = config.welcomeChannelId
      ? member.guild.channels.cache.get(config.welcomeChannelId)
      : member.guild.channels.cache.find((c) => c.name.includes("perkenalan")) ||
        member.guild.channels.cache.find((c) => c.name.includes("general")) ||
        member.guild.channels.cache.find((c) => c.name.includes("welcome"));

    if (!welcomeChannel) return;

    let description;
    if (config.welcomeMessage) {
      description = config.welcomeMessage
        .replace("{user}", `${member}`)
        .replace("{server}", member.guild.name);
    } else {
      description =
        `Halo ${member}! 👋\n\n` +
        `Selamat datang di **${member.guild.name}**! Senang banget kamu bergabung!\n\n` +
        `📋 **Langkah pertama:**\n` +
        `> 1️⃣ Baca peraturan di channel rules\n` +
        `> 2️⃣ Pilih role yang sesuai\n` +
        `> 3️⃣ Perkenalkan dirimu di sini!\n` +
        `> 4️⃣ Mulai ngobrol dan nikmati server!\n\n` +
        `🎉 Kamu adalah member ke-**${member.guild.memberCount}**!`;
    }

    const welcomeEmbed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("✨ Member Baru Bergabung! ✨")
      .setDescription(description)
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
      .addFields(
        { name: "👤 Username", value: member.user.tag, inline: true },
        {
          name: "📅 Bergabung Discord",
          value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`,
          inline: true,
        },
        { name: "👥 Total Member", value: `${member.guild.memberCount}`, inline: true }
      )
      .setFooter({ text: `${member.guild.name} • Semoga betah! 💜` })
      .setTimestamp();

    await welcomeChannel.send({ embeds: [welcomeEmbed] });

    // Auto-role dari config (/autorole set)
    try {
      if (config.autoRoleId) {
        const autoRole = member.guild.roles.cache.get(config.autoRoleId);
        if (autoRole) await member.roles.add(autoRole);
      } else {
        const memberRole = member.guild.roles.cache.find((r) => r.name === "👤 Member");
        if (memberRole) await member.roles.add(memberRole);
      }
    } catch (err) {
      console.error("❌ Gagal kasih auto role:", err.message);
    }
  },
};

const { EmbedBuilder, AuditLogEvent } = require("discord.js");
const { loadConfig } = require("../utils/config");

module.exports = {
  name: "guildBanAdd",
  async execute(ban) {
    const cfg = loadConfig(ban.guild.id);
    if (!cfg.logChannelId) return;
    const ch = ban.guild.channels.cache.get(cfg.logChannelId);
    if (!ch) return;

    await new Promise(r => setTimeout(r, 1000));
    const logs = await ban.guild.fetchAuditLogs({ type: AuditLogEvent.MemberBanAdd, limit: 1 }).catch(() => null);
    const entry = logs?.entries.first();
    const executor = entry?.executor;

    await ch.send({
      embeds: [new EmbedBuilder()
        .setColor(0xed4245)
        .setTitle("🔨 Member Di-ban")
        .addFields(
          { name: "👤 User", value: `${ban.user.tag} (<@${ban.user.id}>)`, inline: true },
          { name: "🔨 Di-ban oleh", value: executor ? `${executor.tag}` : "Tidak diketahui", inline: true },
          { name: "📝 Alasan", value: entry?.reason || "Tidak ada alasan", inline: false },
        )
        .setThumbnail(ban.user.displayAvatarURL())
        .setTimestamp()],
    }).catch(() => {});
  },
};

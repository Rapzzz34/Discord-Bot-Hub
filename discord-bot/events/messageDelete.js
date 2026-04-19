const { EmbedBuilder } = require("discord.js");
const { loadConfig } = require("../utils/config");

module.exports = {
  name: "messageDelete",
  async execute(msg) {
    if (!msg.guild || msg.author?.bot) return;
    const cfg = loadConfig(msg.guild.id);
    if (!cfg.logChannelId || cfg.logMsgDelete === false) return;
    const ch = msg.guild.channels.cache.get(cfg.logChannelId);
    if (!ch) return;

    await ch.send({
      embeds: [new EmbedBuilder()
        .setColor(0xed4245)
        .setTitle("🗑️ Pesan Dihapus")
        .setDescription(`**Oleh:** ${msg.author} (${msg.author?.tag})\n**Channel:** ${msg.channel}\n\n**Isi Pesan:**\n${msg.content?.slice(0,800)||"_tidak bisa dibaca_"}`)
        .setFooter({ text: `User ID: ${msg.author?.id}` })
        .setTimestamp()],
    }).catch(() => {});
  },
};

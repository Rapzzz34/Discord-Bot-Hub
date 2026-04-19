const { EmbedBuilder } = require("discord.js");
const { loadConfig } = require("../utils/config");

module.exports = {
  name: "messageUpdate",
  async execute(oldMsg, newMsg) {
    if (!oldMsg.guild || newMsg.author?.bot) return;
    if (oldMsg.content === newMsg.content) return;

    const cfg = loadConfig(oldMsg.guild.id);
    if (!cfg.logChannelId || cfg.logMsgEdit === false) return;
    const ch = oldMsg.guild.channels.cache.get(cfg.logChannelId);
    if (!ch) return;

    await ch.send({
      embeds: [new EmbedBuilder()
        .setColor(0xfee75c)
        .setTitle("✏️ Pesan Diedit")
        .setDescription(`**Oleh:** ${newMsg.author} (${newMsg.author?.tag})\n**Channel:** ${newMsg.channel}\n\n**Sebelum:**\n${oldMsg.content?.slice(0,500)||"_kosong_"}\n\n**Sesudah:**\n${newMsg.content?.slice(0,500)||"_kosong_"}`)
        .setFooter({ text: `User ID: ${newMsg.author?.id}` })
        .setTimestamp()],
    }).catch(() => {});
  },
};

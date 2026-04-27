const { EmbedBuilder } = require("discord.js");
const { loadConfig } = require("../utils/config");

module.exports = {
  name: "voiceStateUpdate",
  async execute(oldState, newState) {
    const guild  = newState.guild || oldState.guild;
    const config = loadConfig(guild.id);

    // Cek log channel dari config
    const logChannelId = config.voiceLogChannelId || config.logChannelId;
    if (!logChannelId) return;
    const logCh = guild.channels.cache.get(logChannelId);
    if (!logCh) return;

    const member   = newState.member || oldState.member;
    const oldCh    = oldState.channel;
    const newCh    = newState.channel;
    const avatarURL = member.user.displayAvatarURL({ dynamic: true });
    const timestamp = Math.floor(Date.now() / 1000);

    let embed;

    // Join voice
    if (!oldCh && newCh) {
      embed = new EmbedBuilder()
        .setColor(0x57f287)
        .setAuthor({ name: member.user.username, iconURL: avatarURL })
        .setDescription(`🔊 **${member}** join voice channel **${newCh.name}**`)
        .setFooter({ text: `🟢 Join  •  <t:${timestamp}:t>` })
        .setTimestamp();
    }

    // Leave voice
    else if (oldCh && !newCh) {
      embed = new EmbedBuilder()
        .setColor(0xed4245)
        .setAuthor({ name: member.user.username, iconURL: avatarURL })
        .setDescription(`🔇 **${member}** leave voice channel **${oldCh.name}**`)
        .setFooter({ text: `🔴 Leave  •  <t:${timestamp}:t>` })
        .setTimestamp();
    }

    // Move channel
    else if (oldCh && newCh && oldCh.id !== newCh.id) {
      embed = new EmbedBuilder()
        .setColor(0xfee75c)
        .setAuthor({ name: member.user.username, iconURL: avatarURL })
        .setDescription(`🔀 **${member}** pindah voice\n**${oldCh.name}** → **${newCh.name}**`)
        .setFooter({ text: `🟡 Pindah  •  <t:${timestamp}:t>` })
        .setTimestamp();
    }

    // Mute/unmute / deafen — skip, terlalu spam
    else return;

    await logCh.send({ embeds: [embed] }).catch(() => {});
  },
};

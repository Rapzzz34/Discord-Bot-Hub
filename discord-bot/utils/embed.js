const { EmbedBuilder } = require("discord.js");

const COLORS = {
  primary: 0x5865F2,
  success: 0x57F287,
  error: 0xED4245,
  warning: 0xFEE75C,
  music: 0xFF7F50,
  info: 0x5865F2,
};

function successEmbed(title, desc) {
  return new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle(`✅ ${title}`)
    .setDescription(desc)
    .setTimestamp();
}

function errorEmbed(title, desc) {
  return new EmbedBuilder()
    .setColor(COLORS.error)
    .setTitle(`❌ ${title}`)
    .setDescription(desc)
    .setTimestamp();
}

function infoEmbed(title, desc) {
  return new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(`ℹ️ ${title}`)
    .setDescription(desc)
    .setTimestamp();
}

function musicEmbed(title, desc, thumbnail) {
  const embed = new EmbedBuilder()
    .setColor(COLORS.music)
    .setTitle(`🎵 ${title}`)
    .setDescription(desc)
    .setTimestamp();
  if (thumbnail) embed.setThumbnail(thumbnail);
  return embed;
}

function warnEmbed(title, desc) {
  return new EmbedBuilder()
    .setColor(COLORS.warning)
    .setTitle(`⚠️ ${title}`)
    .setDescription(desc)
    .setTimestamp();
}

module.exports = { successEmbed, errorEmbed, infoEmbed, musicEmbed, warnEmbed, COLORS };

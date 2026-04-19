const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType } = require("discord.js");
const { getConfig, saveConfig } = require("../../utils/config");

async function updateStats(guild, config) {
  if (!config.statsChannel) return;
  try {
    const ch = await guild.channels.fetch(config.statsChannel).catch(() => null);
    if (!ch) return;

    await guild.members.fetch();
    const total   = guild.memberCount;
    const bots    = guild.members.cache.filter(m => m.user.bot).size;
    const humans  = total - bots;
    const online  = guild.members.cache.filter(m => !m.user.bot && m.presence?.status !== "offline").size;

    await ch.setName(`📊 Member: ${total}`).catch(() => {});

    if (config.statsMessageId) {
      const msg = await ch.messages.fetch(config.statsMessageId).catch(() => null);
      if (msg) {
        await msg.edit({
          embeds: [
            new EmbedBuilder()
              .setColor(0x5865f2)
              .setTitle(`📊 Statistik ${guild.name}`)
              .addFields(
                { name: "👥 Total Member",  value: `**${total}**`,  inline: true },
                { name: "🙋 Manusia",       value: `**${humans}**`, inline: true },
                { name: "🤖 Bot",           value: `**${bots}**`,   inline: true },
                { name: "🟢 Online",        value: `**${online}**`, inline: true },
              )
              .setTimestamp()
              .setFooter({ text: "Update otomatis tiap 10 menit" }),
          ],
        });
        return;
      }
    }

    const sent = await ch.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle(`📊 Statistik ${guild.name}`)
          .addFields(
            { name: "👥 Total Member",  value: `**${total}**`,  inline: true },
            { name: "🙋 Manusia",       value: `**${humans}**`, inline: true },
            { name: "🤖 Bot",           value: `**${bots}**`,   inline: true },
            { name: "🟢 Online",        value: `**${online}**`, inline: true },
          )
          .setTimestamp()
          .setFooter({ text: "Update otomatis tiap 10 menit" }),
      ],
    });
    config.statsMessageId = sent.id;
    saveConfig(guild.id, config);
  } catch (e) { console.error("stats update:", e.message); }
}

module.exports = {
  updateStats,
  data: new SlashCommandBuilder()
    .setName("statschannel")
    .setDescription("📊 Set channel statistik server yang auto-update")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s =>
      s.setName("set").setDescription("Set channel untuk statistik")
        .addChannelOption(o =>
          o.setName("channel").setDescription("Channel statistik").setRequired(true)
            .addChannelTypes(ChannelType.GuildText)
        )
    )
    .addSubcommand(s => s.setName("hapus").setDescription("Matikan stats channel")),

  async execute(interaction) {
    const sub    = interaction.options.getSubcommand();
    const config = getConfig(interaction.guild.id);

    if (sub === "set") {
      const ch = interaction.options.getChannel("channel");
      config.statsChannel    = ch.id;
      config.statsMessageId  = null;
      saveConfig(interaction.guild.id, config);

      await updateStats(interaction.guild, config);

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle("📊 Stats Channel Aktif!")
            .setDescription(`${ch} akan update statistik server otomatis setiap 10 menit!`),
        ],
        ephemeral: true,
      });
    }

    if (sub === "hapus") {
      delete config.statsChannel;
      delete config.statsMessageId;
      saveConfig(interaction.guild.id, config);
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("📊 Stats Channel Dimatikan!")],
        ephemeral: true,
      });
    }
  },
};

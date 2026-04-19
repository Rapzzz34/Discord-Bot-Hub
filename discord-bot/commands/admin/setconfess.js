const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("setconfess")
    .setDescription("💌 Set channel untuk confess anonim (admin)")
    .addChannelOption(o => o.setName("channel").setDescription("Channel confess").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {
    const ch  = interaction.options.getChannel("channel");
    const cfg = loadConfig(interaction.guild.id);
    cfg.confessChannelId = ch.id;
    saveConfig(interaction.guild.id, cfg);

    await interaction.reply({
      embeds: [new EmbedBuilder().setColor(0x57f287)
        .setDescription(`✅ Channel confess diset ke ${ch}!\nUser bisa kirim confess anonim dengan \`/confess\``)],
      ephemeral: true,
    });
  },
};

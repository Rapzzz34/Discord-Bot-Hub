const { SlashCommandBuilder } = require("discord.js");
const { infoEmbed } = require("../../utils/embed");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("🏓 Cek latensi bot"),

  async execute(interaction, client) {
    const sent = await interaction.reply({ content: "⏳ Mengecek ping...", fetchReply: true });
    const latency = sent.createdTimestamp - interaction.createdTimestamp;
    const wsLatency = client.ws.ping;

    return interaction.editReply({
      content: null,
      embeds: [
        infoEmbed(
          "🏓 Pong!",
          `📡 **Latensi Bot:** \`${latency}ms\`\n⚡ **WebSocket:** \`${wsLatency}ms\`\n🟢 **Status:** Online`
        ),
      ],
    });
  },
};

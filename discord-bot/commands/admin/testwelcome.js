const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require("discord.js");
const { loadConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("testwelcome")
    .setDescription("🧪 Preview pesan welcome seperti ada member baru masuk")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const config = loadConfig(interaction.guildId);
    const member = interaction.member;

    const targetChannel = config.welcomeChannelId
      ? interaction.guild.channels.cache.get(config.welcomeChannelId)
      : interaction.guild.channels.cache.find((c) => c.name.includes("perkenalan")) ||
        interaction.guild.channels.cache.find((c) => c.name.includes("general"));

    if (!targetChannel) {
      return interaction.reply({
        content: "❌ Channel welcome belum diatur! Pakai `/setwelcome` dulu.",
        ephemeral: true,
      });
    }

    let description;
    if (config.welcomeMessage) {
      description = config.welcomeMessage
        .replace("{user}", `${member}`)
        .replace("{server}", interaction.guild.name);
    } else {
      description =
        `Halo ${member}! 👋\n\n` +
        `Selamat datang di **${interaction.guild.name}**! Senang banget kamu bergabung!\n\n` +
        `📋 **Langkah pertama:**\n` +
        `> 1️⃣ Baca peraturan di channel rules\n` +
        `> 2️⃣ Pilih role yang sesuai\n` +
        `> 3️⃣ Perkenalkan dirimu di sini!\n` +
        `> 4️⃣ Mulai ngobrol dan nikmati server!\n\n` +
        `🎉 Kamu adalah member ke-**${interaction.guild.memberCount}**!`;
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
        { name: "👥 Total Member", value: `${interaction.guild.memberCount}`, inline: true }
      )
      .setFooter({ text: `${interaction.guild.name} • Semoga betah! 💜` })
      .setTimestamp();

    await targetChannel.send({ embeds: [welcomeEmbed] });

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x57f287)
          .setTitle("🧪 Preview Dikirim!")
          .setDescription(`Pesan welcome sudah dikirim ke ${targetChannel}! Cek channel itu ya.`),
      ],
      ephemeral: true,
    });
  },
};

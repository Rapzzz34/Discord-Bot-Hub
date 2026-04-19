const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { getConfig, saveConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("automod")
    .setDescription("🛡️ Kelola filter kata otomatis")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s =>
      s.setName("tambah").setDescription("Tambah kata yang dilarang")
        .addStringOption(o => o.setName("kata").setDescription("Kata yang mau diblokir").setRequired(true))
    )
    .addSubcommand(s =>
      s.setName("hapus").setDescription("Hapus kata dari blacklist")
        .addStringOption(o => o.setName("kata").setDescription("Kata yang mau dihapus").setRequired(true))
    )
    .addSubcommand(s => s.setName("list").setDescription("Lihat semua kata terlarang"))
    .addSubcommand(s =>
      s.setName("toggle").setDescription("Nyalakan/matikan automod")
        .addBooleanOption(o => o.setName("aktif").setDescription("Aktif atau tidak?").setRequired(true))
    ),

  async execute(interaction) {
    const sub    = interaction.options.getSubcommand();
    const config = getConfig(interaction.guild.id);
    if (!config.automod) config.automod = { aktif: true, kata: [] };

    if (sub === "tambah") {
      const kata = interaction.options.getString("kata").toLowerCase();
      if (config.automod.kata.includes(kata))
        return interaction.reply({ content: "❌ Kata itu sudah ada di blacklist!", ephemeral: true });
      config.automod.kata.push(kata);
      saveConfig(interaction.guild.id, config);
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("🛡️ Kata Ditambah!").setDescription(`**${kata}** masuk blacklist.`)],
      });
    }

    if (sub === "hapus") {
      const kata = interaction.options.getString("kata").toLowerCase();
      config.automod.kata = config.automod.kata.filter(k => k !== kata);
      saveConfig(interaction.guild.id, config);
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("🗑️ Kata Dihapus!").setDescription(`**${kata}** dihapus dari blacklist.`)],
      });
    }

    if (sub === "list") {
      const list = config.automod.kata;
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle(`🛡️ Blacklist Kata (${list.length})`)
            .setDescription(list.length > 0 ? list.map(k => `• ||${k}||`).join("\n") : "Belum ada kata terlarang.")
            .addFields({ name: "Status", value: config.automod.aktif ? "✅ Aktif" : "❌ Nonaktif" }),
        ],
        ephemeral: true,
      });
    }

    if (sub === "toggle") {
      config.automod.aktif = interaction.options.getBoolean("aktif");
      saveConfig(interaction.guild.id, config);
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.automod.aktif ? 0x57f287 : 0xed4245)
            .setTitle("🛡️ Automod " + (config.automod.aktif ? "Diaktifkan!" : "Dimatikan!"))
            .setDescription(config.automod.aktif ? "Bot akan hapus pesan berisi kata terlarang." : "Automod tidak aktif."),
        ],
      });
    }
  },
};

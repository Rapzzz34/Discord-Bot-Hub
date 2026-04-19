const { SlashCommandBuilder, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, PermissionFlagsBits } = require("discord.js");

const activeGW = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("giveaway")
    .setDescription("🎁 Buat giveaway!")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption(o => o.setName("hadiah").setDescription("Apa hadiahnya?").setRequired(true))
    .addIntegerOption(o => o.setName("durasi").setDescription("Durasi menit").setRequired(true).setMinValue(1).setMaxValue(1440))
    .addIntegerOption(o => o.setName("pemenang").setDescription("Jumlah pemenang (default: 1)").setMinValue(1).setMaxValue(5)),

  async execute(interaction) {
    const hadiah    = interaction.options.getString("hadiah");
    const durasi    = interaction.options.getInteger("durasi");
    const nPemenang = interaction.options.getInteger("pemenang") || 1;
    const endTime   = Date.now() + durasi * 60_000;
    const gwId      = `gw_${interaction.id}`;
    const peserta   = new Set();

    activeGW.set(gwId, { hadiah, peserta, ended: false });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(gwId).setLabel("🎉 Ikut Giveaway!").setStyle(ButtonStyle.Success)
    );

    const buildEmbed = (final = false, pemenang = []) => new EmbedBuilder()
      .setColor(final ? 0x57f287 : 0xfee75c)
      .setTitle(`🎁 GIVEAWAY: ${hadiah}`)
      .setDescription(
        final
          ? (pemenang.length > 0
            ? `🎉 Selamat kepada: ${pemenang.map(id => `<@${id}>`).join(", ")}!\n\nHubungi <@${interaction.user.id}> untuk klaim hadiah!`
            : "Tidak ada peserta. Giveaway batal!")
          : `Klik tombol di bawah untuk ikut!\n\n⏰ Berakhir: <t:${Math.floor(endTime / 1000)}:R>\n🏆 Pemenang: **${nPemenang}** orang`
      )
      .addFields({ name: "👥 Peserta", value: `${peserta.size} orang`, inline: true })
      .setFooter({ text: final ? "Giveaway selesai!" : `Dihosting oleh ${interaction.user.username}` });

    await interaction.reply({ embeds: [buildEmbed()], components: [row] });
    const msg = await interaction.fetchReply();

    // Store ref untuk update peserta count
    activeGW.get(gwId).msg = msg;
    activeGW.get(gwId).embed = buildEmbed;

    setTimeout(async () => {
      const gw = activeGW.get(gwId);
      if (!gw || gw.ended) return;
      gw.ended = true;
      activeGW.delete(gwId);

      const pool     = [...gw.peserta];
      const winners  = [];
      for (let i = 0; i < Math.min(nPemenang, pool.length); i++) {
        const idx = Math.floor(Math.random() * pool.length);
        winners.push(pool.splice(idx, 1)[0]);
      }

      try {
        await msg.edit({ embeds: [buildEmbed(true, winners)], components: [] });
        if (winners.length > 0) {
          await interaction.followUp(`🎉 Selamat ${winners.map(id => `<@${id}>`).join(", ")}! Kamu menang **${hadiah}**!`);
        }
      } catch {}
    }, durasi * 60_000);

    // Export activeGW buat dihandle di index.js
    module.exports.activeGW = activeGW;
  },
};

module.exports.activeGW = activeGW;

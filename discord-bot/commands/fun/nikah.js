const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/marriages.json");

function load() { try { return JSON.parse(fs.readFileSync(DATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(DATA, JSON.stringify(d, null, 2)); }

const pending = new Map();
module.exports.pending = pending;

module.exports = {
  pending,
  data: new SlashCommandBuilder()
    .setName("nikah")
    .setDescription("💍 Lamar seseorang untuk nikah virtual di server!")
    .addSubcommand(s => s.setName("lamar").setDescription("Lamar user lain").addUserOption(o => o.setName("user").setDescription("Yang mau dilamar").setRequired(true)))
    .addSubcommand(s => s.setName("cerai").setDescription("Cerai dari pasanganmu 💔"))
    .addSubcommand(s => s.setName("status").setDescription("Lihat status pernikahan")),

  async handleAcc(interaction, reqId) {
    const req = pending.get(reqId);
    if (!req) return interaction.reply({ content: "❌ Lamaran sudah kadaluarsa!", ephemeral: true });
    if (interaction.user.id !== req.targetId) return interaction.reply({ content: "❌ Bukan buat kamu!", ephemeral: true });
    pending.delete(reqId);
    const data = load();
    if (!data[req.guildId]) data[req.guildId] = {};
    data[req.guildId][req.userId]   = { partner: req.targetId, since: Date.now() };
    data[req.guildId][req.targetId] = { partner: req.userId,   since: Date.now() };
    save(data);

    // Update pesan lamaran (hapus tombol)
    await interaction.update({ embeds: [new EmbedBuilder().setColor(0xff6b9d).setTitle("💍 Lamaran Diterima!")
      .setDescription(`<@${req.targetId}> menerima lamaran <@${req.userId}>! 🥹`)], components: [] });

    // Umumkan ke semua orang di channel yang sama
    await interaction.channel.send({
      content: `@everyone`,
      embeds: [new EmbedBuilder()
        .setColor(0xff6b9d)
        .setTitle("💍🎊 PERNIKAHAN BARU! 🎊💍")
        .setDescription(
          `Dengan bangga kami umumkan...\n\n` +
          `**<@${req.userId}>** dan **<@${req.targetId}>** resmi menjadi pasangan!\n\n` +
          `🥂 Selamat menempuh hidup baru!\n` +
          `❤️ Semoga langgeng dan bahagia selalu~`
        )
        .setFooter({ text: "Ketik /nikah status untuk lihat info pasanganmu!" })
        .setTimestamp()],
    });
  },

  async handleTolak(interaction, reqId) {
    const req = pending.get(reqId);
    if (!req) return interaction.reply({ content: "❌ Lamaran sudah kadaluarsa!", ephemeral: true });
    if (interaction.user.id !== req.targetId) return interaction.reply({ content: "❌ Bukan buat kamu!", ephemeral: true });
    pending.delete(reqId);
    await interaction.update({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("💔 Lamaran Ditolak")
      .setDescription(`<@${req.targetId}> menolak lamaran <@${req.userId}>. Semangat terus! 😢`)], components: [] });
  },

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const data = load();
    const gid  = interaction.guild.id;
    const uid  = interaction.user.id;
    if (!data[gid]) data[gid] = {};

    if (sub === "lamar") {
      const target = interaction.options.getUser("user");
      if (target.id === uid) return interaction.reply({ content: "❌ Masa lamar diri sendiri 😂", ephemeral: true });
      if (target.bot) return interaction.reply({ content: "❌ Bot nggak bisa dinikahi 🤖", ephemeral: true });
      if (data[gid][uid]) return interaction.reply({ content: `❌ Kamu sudah menikah dengan <@${data[gid][uid].partner}>! Cerai dulu.`, ephemeral: true });
      if (data[gid][target.id]) return interaction.reply({ content: `❌ ${target.username} sudah menikah!`, ephemeral: true });

      const reqId = `nikah_${uid}_${Date.now()}`;
      pending.set(reqId, { userId: uid, targetId: target.id, guildId: gid });
      setTimeout(() => pending.delete(reqId), 5 * 60 * 1000);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`nikah_acc_${reqId}`).setLabel("💍 Terima Lamaran").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`nikah_tolak_${reqId}`).setLabel("💔 Tolak").setStyle(ButtonStyle.Danger),
      );
      return interaction.reply({ content: `${target}`, embeds: [new EmbedBuilder().setColor(0xff6b9d).setTitle("💍 Ada Lamaran!")
        .setDescription(`<@${uid}> melamar **${target.username}**!\n\n${target.username}, kamu mau terima nggak? 🥺`)], components: [row] });
    }

    if (sub === "cerai") {
      const pernikahan = data[gid][uid];
      if (!pernikahan) return interaction.reply({ content: "❌ Kamu belum menikah!", ephemeral: true });
      const partner = pernikahan.partner;
      delete data[gid][uid];
      delete data[gid][partner];
      save(data);
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("💔 Resmi Bercerai")
        .setDescription(`<@${uid}> dan <@${partner}> telah bercerai. Semoga baik-baik saja...`)] });
    }

    if (sub === "status") {
      const pernikahan = data[gid][uid];
      if (!pernikahan) return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x5865f2).setDescription("💔 Kamu masih jomblo! Coba `/nikah lamar @someone`")] });
      const sejak = Math.floor(pernikahan.since / 1000);
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0xff6b9d).setTitle("💍 Status Pernikahan")
        .setDescription(`❤️ Pasangan: <@${pernikahan.partner}>\n📅 Menikah sejak: <t:${sejak}:D> (<t:${sejak}:R>)`)] });
    }
  },
};

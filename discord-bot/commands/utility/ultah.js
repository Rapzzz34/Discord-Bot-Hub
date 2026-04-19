const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs   = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "../../data/birthdays.json");

function load() { try { return JSON.parse(fs.readFileSync(DATA, "utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(DATA, JSON.stringify(d, null, 2)); }

function nextBirthday(bulan, hari) {
  const now = new Date();
  const thn = now.getFullYear();
  let bd = new Date(thn, bulan - 1, hari);
  if (bd <= now) bd = new Date(thn + 1, bulan - 1, hari);
  const sisa = Math.ceil((bd - now) / 86_400_000);
  return sisa;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ultah")
    .setDescription("🎂 Manajemen ulang tahun")
    .addSubcommand(s => s.setName("daftar")
      .setDescription("Daftarkan tanggal lahirmu")
      .addIntegerOption(o => o.setName("bulan").setDescription("Bulan lahir (1-12)").setRequired(true).setMinValue(1).setMaxValue(12))
      .addIntegerOption(o => o.setName("hari").setDescription("Tanggal lahir (1-31)").setRequired(true).setMinValue(1).setMaxValue(31))
    )
    .addSubcommand(s => s.setName("cek").setDescription("Lihat ultah member").addUserOption(o => o.setName("user").setDescription("User")))
    .addSubcommand(s => s.setName("list").setDescription("Lihat list ultah server"))
    .addSubcommand(s => s.setName("setup").setDescription("Set channel pengumuman ultah (admin)").addChannelOption(o => o.setName("channel").setDescription("Channel").setRequired(true))),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const data = load();
    const gid  = interaction.guild.id;

    if (sub === "daftar") {
      const bulan = interaction.options.getInteger("bulan");
      const hari  = interaction.options.getInteger("hari");
      if (!data[gid]) data[gid] = { channel: null, users: {} };
      data[gid].users[interaction.user.id] = {
        username: interaction.user.username,
        bulan, hari,
        registered: Date.now(),
      };
      save(data);
      const sisa = nextBirthday(bulan, hari);
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xff6b9d)
          .setTitle("🎂 Ultah Terdaftar!")
          .setDescription(`Tanggal lahirmu: **${hari}/${bulan}**\nUltah berikutnya dalam **${sisa} hari**! 🥳`)],
        ephemeral: true,
      });
    }

    if (sub === "cek") {
      const target = interaction.options.getUser("user") || interaction.user;
      const users  = data[gid]?.users || {};
      const u      = users[target.id];
      if (!u) return interaction.reply({ content: `❌ **${target.username}** belum daftarin ultahnya!`, ephemeral: true });
      const sisa   = nextBirthday(u.bulan, u.hari);
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xff6b9d)
          .setTitle(`🎂 Ultah ${target.username}`)
          .setDescription(`📅 Tanggal: **${u.hari}/${u.bulan}**\n⏳ Berikutnya dalam: **${sisa} hari**`)
          .setThumbnail(target.displayAvatarURL())],
      });
    }

    if (sub === "list") {
      const users = data[gid]?.users || {};
      const list  = Object.values(users).sort((a, b) => {
        const sa = nextBirthday(a.bulan, a.hari);
        const sb = nextBirthday(b.bulan, b.hari);
        return sa - sb;
      }).slice(0, 15);

      if (!list.length) return interaction.reply({ content: "❌ Belum ada yang daftar ultah!", ephemeral: true });

      const desc = list.map(u => {
        const sisa = nextBirthday(u.bulan, u.hari);
        return `**${u.username}** — ${u.hari}/${u.bulan} _(${sisa} hari lagi)_`;
      }).join("\n");

      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xff6b9d).setTitle("🎂 Daftar Ultah Server").setDescription(desc)],
      });
    }

    if (sub === "setup") {
      if (!interaction.member.permissions.has(8n))
        return interaction.reply({ content: "❌ Hanya admin!", ephemeral: true });
      const ch = interaction.options.getChannel("channel");
      if (!data[gid]) data[gid] = { channel: null, users: {} };
      data[gid].channel = ch.id;
      save(data);
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0x57f287)
          .setDescription(`✅ Channel pengumuman ultah diset ke ${ch}!`)],
        ephemeral: true,
      });
    }
  },
};

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/counters.json");

function load() { try { return JSON.parse(fs.readFileSync(DATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(DATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("counter")
    .setDescription("🔢 Buat counter angka yang bisa di-update member!")
    .addSubcommand(s=>s.setName("buat").setDescription("Buat counter baru di channel ini")
      .addStringOption(o=>o.setName("nama").setDescription("Nama counter (contoh: Gol, Streak, Win)").setRequired(true))
      .addIntegerOption(o=>o.setName("awal").setDescription("Nilai awal counter")))
    .addSubcommand(s=>s.setName("tambah").setDescription("Tambah counter (+1)")
      .addStringOption(o=>o.setName("nama").setDescription("Nama counter").setRequired(true)))
    .addSubcommand(s=>s.setName("kurang").setDescription("Kurangi counter (-1)")
      .addStringOption(o=>o.setName("nama").setDescription("Nama counter").setRequired(true)))
    .addSubcommand(s=>s.setName("reset").setDescription("Reset counter ke 0 (admin)")
      .addStringOption(o=>o.setName("nama").setDescription("Nama counter").setRequired(true)))
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat semua counter di server")),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const gid  = interaction.guild.id;
    const data = load();
    if (!data[gid]) data[gid] = {};

    if (sub === "buat") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content:"❌ Butuh permission Manage Guild!", ephemeral:true });
      const nama = interaction.options.getString("nama");
      const awal = interaction.options.getInteger("awal") || 0;
      data[gid][nama] = { nilai:awal, dibuat:interaction.user.id, history:[] };
      save(data);
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle(`🔢 Counter "${nama}" Dibuat!`)
        .setDescription(`Nilai awal: **${awal}**\n\nGunakan \`/counter tambah ${nama}\` atau \`/counter kurang ${nama}\``)] });
    }

    if (sub === "tambah" || sub === "kurang") {
      const nama = interaction.options.getString("nama");
      if (!data[gid][nama]) return interaction.reply({ content:`❌ Counter "${nama}" tidak ada!`, ephemeral:true });
      const delta = sub==="tambah"?1:-1;
      data[gid][nama].nilai += delta;
      data[gid][nama].history = [...(data[gid][nama].history||[]).slice(-9), { uid:interaction.user.id, delta, waktu:Date.now() }];
      save(data);
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(sub==="tambah"?0x57f287:0xed4245)
        .setDescription(`${sub==="tambah"?"➕":"➖"} **${nama}**: **${data[gid][nama].nilai}** (${sub==="tambah"?"+1":"-1"} oleh ${interaction.user.username})`)] });
    }

    if (sub === "reset") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content:"❌ Butuh permission Manage Guild!", ephemeral:true });
      const nama = interaction.options.getString("nama");
      if (!data[gid][nama]) return interaction.reply({ content:`❌ Counter "${nama}" tidak ada!`, ephemeral:true });
      data[gid][nama].nilai = 0; data[gid][nama].history = [];
      save(data);
      return interaction.reply({ content:`✅ Counter **"${nama}"** di-reset ke **0**!` });
    }

    if (sub === "lihat") {
      const counters = Object.entries(data[gid]);
      if (!counters.length) return interaction.reply({ content:"❌ Belum ada counter! Buat dengan `/counter buat`", ephemeral:true });
      const desc = counters.map(([n,c])=>`🔢 **${n}**: **${c.nilai}**`).join("\n");
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🔢 Semua Counter Server").setDescription(desc)] });
    }
  },
};

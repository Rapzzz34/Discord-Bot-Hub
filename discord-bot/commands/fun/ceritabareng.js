const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/stories.json");

function load() { try { return JSON.parse(fs.readFileSync(DATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(DATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ceritabareng")
    .setDescription("📖 Buat cerita bersama! Tiap orang tambah 1-2 kalimat")
    .addSubcommand(s=>s.setName("mulai").setDescription("Mulai cerita baru")
      .addStringOption(o=>o.setName("pembuka").setDescription("Kalimat pembuka cerita (1-2 kalimat)").setRequired(true)))
    .addSubcommand(s=>s.setName("lanjut").setDescription("Tambah kelanjutan cerita")
      .addStringOption(o=>o.setName("kalimat").setDescription("Tambahan kamu (max 200 karakter)").setRequired(true)))
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat cerita yang sedang berjalan"))
    .addSubcommand(s=>s.setName("selesai").setDescription("Akhiri dan tampilkan cerita lengkap")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const gid = interaction.guild.id;
    const uid = interaction.user.id;
    const data = load();

    if (sub === "mulai") {
      const pembuka = interaction.options.getString("pembuka").slice(0,300);
      data[gid] = { cerita:[{ uid, teks:pembuka }], lastUid:uid, mulai:Date.now() };
      save(data);
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle("📖 Cerita Baru Dimulai!")
        .setDescription(`**${interaction.user.username}:** ${pembuka}\n\n_Lanjutkan dengan \`/ceritabareng lanjut\`!_`)
        .setFooter({ text:"Bergantian, tiap orang 1-2 kalimat saja ya!" })] });
    }

    if (sub === "lanjut") {
      if (!data[gid]) return interaction.reply({ content:"❌ Belum ada cerita aktif! Mulai dengan `/ceritabareng mulai`", ephemeral:true });
      if (data[gid].lastUid===uid) return interaction.reply({ content:"❌ Giliran orang lain dulu! Jangan monopoli ceritanya 😄", ephemeral:true });
      const kalimat = interaction.options.getString("kalimat").slice(0,200);
      data[gid].cerita.push({ uid, teks:kalimat });
      data[gid].lastUid = uid;
      save(data);
      const preview = data[gid].cerita.slice(-3).map(c=>`<@${c.uid}>: ${c.teks}`).join("\n");
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle("📖 Cerita Berlanjut...")
        .setDescription(`...${preview}\n\n_Total: ${data[gid].cerita.length} bagian_`)
        .setFooter({ text:"Lanjutkan ceritanya! /ceritabareng lanjut" })] });
    }

    if (sub === "lihat") {
      if (!data[gid]||!data[gid].cerita?.length) return interaction.reply({ content:"❌ Belum ada cerita aktif!", ephemeral:true });
      const teks = data[gid].cerita.map(c=>`**<@${c.uid}>:** ${c.teks}`).join("\n\n");
      const chunks = teks.match(/[\s\S]{1,3500}/g)||[teks];
      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle("📖 Cerita Sejauh Ini...").setDescription(chunks[0])] });
      for(let i=1;i<chunks.length;i++) await interaction.followUp({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setDescription(chunks[i])] });
    }

    if (sub === "selesai") {
      if (!data[gid]) return interaction.reply({ content:"❌ Tidak ada cerita aktif!", ephemeral:true });
      const teks = data[gid].cerita.map(c=>`${c.teks}`).join(" ");
      const kontributor = [...new Set(data[gid].cerita.map(c=>c.uid))];
      delete data[gid]; save(data);
      const chunks = teks.match(/[\s\S]{1,3500}/g)||[teks];
      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("📖 ✨ CERITA SELESAI!")
        .setDescription(chunks[0]).setFooter({ text:`Kontributor: ${kontributor.length} orang` })] });
      for(let i=1;i<chunks.length;i++) await interaction.followUp({ embeds:[new EmbedBuilder().setColor(0x57f287).setDescription(chunks[i])] });
      if (kontributor.length > 1) await interaction.followUp({ content:`Terima kasih kepada: ${kontributor.map(u=>`<@${u}>`).join(", ")} yang sudah kontribusi ke cerita ini! 📖✨` });
    }
  },
};

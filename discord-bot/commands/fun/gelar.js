const {
  SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits,
} = require("discord.js");
const fs   = require("fs");
const path = require("path");

const GFILE = path.join(__dirname, "../../data/gelar.json");
const EFILE = path.join(__dirname, "../../data/economy.json");

// ── Default gelar bawaan ────────────────────────────────────────────────────
const DEFAULT_TITLES = {
  "Benih":    { emoji: "🌱", harga: 300,   warna: 0x2ecc71, desc: "Awal perjalanan" },
  "Pengembara":{ emoji: "🧭", harga: 800,   warna: 0x3498db, desc: "Mulai menjelajah" },
  "Bintang":  { emoji: "⭐", harga: 1500,  warna: 0xf1c40f, desc: "Mulai bersinar" },
  "Permata":  { emoji: "💎", harga: 3000,  warna: 0x1abc9c, desc: "Langka dan bernilai" },
  "Pejuang":  { emoji: "⚔️", harga: 5000,  warna: 0xe74c3c, desc: "Tak pernah menyerah" },
  "Sultan":   { emoji: "🤑", harga: 8000,  warna: 0xf39c12, desc: "Hartawan sejati" },
  "Raja":     { emoji: "👑", harga: 12000, warna: 0xe67e22, desc: "Penguasa server" },
  "Legenda":  { emoji: "🔥", harga: 20000, warna: 0x9b59b6, desc: "Namamu abadi" },
};

function loadGelar() {
  try { return JSON.parse(fs.readFileSync(GFILE, "utf8")); }
  catch { return { titles: { ...DEFAULT_TITLES }, guilds: {}, users: {} }; }
}
function saveGelar(d) { fs.writeFileSync(GFILE, JSON.stringify(d, null, 2)); }

function loadEcon() {
  try { return JSON.parse(fs.readFileSync(EFILE, "utf8")); } catch { return {}; }
}
function saveEcon(d) { fs.writeFileSync(EFILE, JSON.stringify(d, null, 2)); }

// ── Dapatkan atau buat Discord role untuk gelar ─────────────────────────────
async function getOrCreateRole(guild, namaGelar, titleData, gData) {
  const gid = guild.id;
  if (!gData.guilds[gid]) gData.guilds[gid] = { titleRoles: {} };

  const existingId = gData.guilds[gid].titleRoles?.[namaGelar];
  if (existingId) {
    const role = guild.roles.cache.get(existingId);
    if (role) return role;
  }

  // Buat role baru
  const displayName = `${titleData.emoji} ${namaGelar}`;
  const role = await guild.roles.create({
    name:   displayName,
    color:  titleData.warna,
    reason: `Gelar bot — ${namaGelar}`,
    permissions: [],
  });

  gData.guilds[gid].titleRoles[namaGelar] = role.id;
  saveGelar(gData);
  return role;
}

// ── Ambil semua role gelar milik guild ──────────────────────────────────────
function getAllGelarRoleIds(guildId, gData) {
  return Object.values(gData.guilds?.[guildId]?.titleRoles || {});
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("gelar")
    .setDescription("🏅 Sistem Gelar — beli & pakai title yang muncul di samping namamu!")

    .addSubcommand(s => s.setName("toko").setDescription("🛒 Lihat semua gelar yang tersedia"))

    .addSubcommand(s => s.setName("beli").setDescription("💰 Beli gelar dengan koin")
      .addStringOption(o => o.setName("nama").setDescription("Nama gelar yang mau dibeli").setRequired(true)))

    .addSubcommand(s => s.setName("pakai").setDescription("✨ Pakai/aktifkan gelar (muncul di samping nama)")
      .addStringOption(o => o.setName("nama").setDescription("Nama gelar yang mau dipakai").setRequired(true)))

    .addSubcommand(s => s.setName("lepas").setDescription("❌ Lepas gelar aktif"))

    .addSubcommand(s => s.setName("koleksi").setDescription("🎒 Lihat koleksi gelarmu")
      .addUserOption(o => o.setName("user").setDescription("Lihat koleksi user lain (opsional)")))

    .addSubcommand(s => s.setName("tambah").setDescription("➕ [Admin] Tambah gelar baru ke toko")
      .addStringOption(o => o.setName("nama").setDescription("Nama gelar").setRequired(true))
      .addIntegerOption(o => o.setName("harga").setDescription("Harga koin").setRequired(true).setMinValue(1))
      .addStringOption(o => o.setName("emoji").setDescription("Emoji gelar").setRequired(true))
      .addStringOption(o => o.setName("deskripsi").setDescription("Deskripsi singkat"))
      .addStringOption(o => o.setName("warna").setDescription("Warna hex role (contoh: #FF5733)")))

    .addSubcommand(s => s.setName("hapus").setDescription("🗑️ [Admin] Hapus gelar dari toko")
      .addStringOption(o => o.setName("nama").setDescription("Nama gelar yang dihapus").setRequired(true))),

  async execute(interaction) {
    const sub   = interaction.options.getSubcommand();
    const gData = loadGelar();
    const uid   = interaction.user.id;

    // ── TOKO ─────────────────────────────────────────────────────────────────
    if (sub === "toko") {
      const econ  = loadEcon();
      const koin  = econ[uid]?.coins || 0;
      const owned = gData.users?.[uid]?.owned || [];

      const rows = Object.entries(gData.titles).map(([nama, t]) => {
        const sudahPunya = owned.includes(nama);
        const bisa       = koin >= t.harga && !sudahPunya;
        const status     = sudahPunya ? "✅" : bisa ? "💰" : "🔒";
        return `${status} **${t.emoji} ${nama}** — **${t.harga.toLocaleString()} koin**\n> _${t.desc || "Gelar eksklusif"}_`;
      }).join("\n\n");

      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0x9b59b6)
        .setTitle("🏅 Toko Gelar")
        .setDescription(rows || "Belum ada gelar tersedia.")
        .addFields({ name: "💰 Koinmu", value: `**${koin.toLocaleString()}** koin`, inline: true })
        .setFooter({ text: "✅ = sudah punya  |  💰 = bisa beli  |  🔒 = koin kurang\nGunakan /gelar beli [nama] untuk membeli" })
      ] });
    }

    // ── BELI ──────────────────────────────────────────────────────────────────
    if (sub === "beli") {
      const nama = interaction.options.getString("nama");
      const titleEntry = Object.entries(gData.titles).find(
        ([n]) => n.toLowerCase() === nama.toLowerCase()
      );
      if (!titleEntry)
        return interaction.reply({ content: `❌ Gelar **"${nama}"** tidak ada! Cek \`/gelar toko\` ya.`, ephemeral: true });

      const [namaAsli, titleData] = titleEntry;
      if (!gData.users[uid]) gData.users[uid] = { owned: [], active: null };
      if (gData.users[uid].owned.includes(namaAsli))
        return interaction.reply({ content: `❌ Kamu sudah punya gelar **${titleData.emoji} ${namaAsli}**!`, ephemeral: true });

      const econ = loadEcon();
      if (!econ[uid]) econ[uid] = { coins: 0 };
      if ((econ[uid].coins || 0) < titleData.harga)
        return interaction.reply({ content: `❌ Koin kurang! Punya **${(econ[uid].coins || 0).toLocaleString()}**, butuh **${titleData.harga.toLocaleString()}**.`, ephemeral: true });

      econ[uid].coins -= titleData.harga;
      saveEcon(econ);
      gData.users[uid].owned.push(namaAsli);
      saveGelar(gData);

      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(titleData.warna)
        .setTitle("🎉 Gelar Dibeli!")
        .setDescription(`Kamu mendapatkan gelar **${titleData.emoji} ${namaAsli}**!\n\n> _${titleData.desc || ""}_\n\n✨ Pakai sekarang dengan \`/gelar pakai ${namaAsli}\`!`)
        .addFields({ name: "💰 Sisa koin", value: `${econ[uid].coins.toLocaleString()}`, inline: true })
      ] });
    }

    // ── PAKAI ─────────────────────────────────────────────────────────────────
    if (sub === "pakai") {
      const nama = interaction.options.getString("nama");
      const titleEntry = Object.entries(gData.titles).find(
        ([n]) => n.toLowerCase() === nama.toLowerCase()
      );
      if (!titleEntry)
        return interaction.reply({ content: `❌ Gelar **"${nama}"** tidak ada!`, ephemeral: true });

      const [namaAsli, titleData] = titleEntry;
      const owned = gData.users?.[uid]?.owned || [];
      if (!owned.includes(namaAsli))
        return interaction.reply({ content: `❌ Kamu belum punya gelar ini! Beli dulu dengan \`/gelar beli ${namaAsli}\`.`, ephemeral: true });

      await interaction.deferReply();

      try {
        const member  = interaction.member;
        const allRIds = getAllGelarRoleIds(interaction.guild.id, gData);

        // Lepas semua gelar lama
        for (const rId of allRIds) {
          if (member.roles.cache.has(rId)) {
            await member.roles.remove(rId).catch(() => {});
          }
        }

        // Pasang gelar baru
        const role = await getOrCreateRole(interaction.guild, namaAsli, titleData, gData);
        await member.roles.add(role);

        if (!gData.users[uid]) gData.users[uid] = { owned: [], active: null };
        gData.users[uid].active = namaAsli;
        saveGelar(gData);

        return interaction.editReply({ embeds: [new EmbedBuilder()
          .setColor(titleData.warna)
          .setTitle("✨ Gelar Dipakai!")
          .setDescription(`**${titleData.emoji} ${namaAsli}** sekarang muncul di samping namamu!\n\n> _${titleData.desc || ""}_`)
          .setFooter({ text: "Lepas kapan saja dengan /gelar lepas" })
        ] });
      } catch (e) {
        console.error("gelar pakai error:", e.message);
        return interaction.editReply({ content: `❌ Gagal pasang role: ${e.message}\nPastikan role bot berada di atas role gelar.` });
      }
    }

    // ── LEPAS ─────────────────────────────────────────────────────────────────
    if (sub === "lepas") {
      const activeGelar = gData.users?.[uid]?.active;
      if (!activeGelar)
        return interaction.reply({ content: "❌ Kamu tidak sedang memakai gelar apapun!", ephemeral: true });

      await interaction.deferReply({ ephemeral: true });

      const allRIds = getAllGelarRoleIds(interaction.guild.id, gData);
      for (const rId of allRIds) {
        if (interaction.member.roles.cache.has(rId)) {
          await interaction.member.roles.remove(rId).catch(() => {});
        }
      }

      gData.users[uid].active = null;
      saveGelar(gData);

      const titleData = gData.titles[activeGelar];
      return interaction.editReply({ content: `✅ Gelar **${titleData?.emoji || ""} ${activeGelar}** dilepas. Namamu kembali bersih!` });
    }

    // ── KOLEKSI ───────────────────────────────────────────────────────────────
    if (sub === "koleksi") {
      const target    = interaction.options.getUser("user") || interaction.user;
      const targetUid = target.id;
      const userData  = gData.users?.[targetUid];
      const owned     = userData?.owned || [];
      const active    = userData?.active;

      if (!owned.length)
        return interaction.reply({ content: `📭 ${target.id === uid ? "Kamu" : target.username} belum punya gelar apapun!`, ephemeral: true });

      const rows = owned.map(nama => {
        const t   = gData.titles[nama];
        const tag = nama === active ? " ← **aktif**" : "";
        return `${t?.emoji || "🏅"} **${nama}**${tag} — _${t?.desc || ""}_`;
      }).join("\n");

      const member = interaction.guild.members.cache.get(targetUid);
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0x9b59b6)
        .setTitle(`🎒 Koleksi Gelar — ${target.username}`)
        .setDescription(rows)
        .setThumbnail(target.displayAvatarURL({ dynamic: true }))
        .setFooter({ text: `${owned.length} gelar dimiliki` })
      ] });
    }

    // ── TAMBAH (admin) ────────────────────────────────────────────────────────
    if (sub === "tambah") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content: "❌ Butuh permission Manage Guild!", ephemeral: true });

      const nama  = interaction.options.getString("nama");
      const harga = interaction.options.getInteger("harga");
      const emoji = interaction.options.getString("emoji");
      const desc  = interaction.options.getString("deskripsi") || "Gelar eksklusif";
      const hex   = interaction.options.getString("warna") || "#9B59B6";
      const warna = parseInt(hex.replace("#", ""), 16) || 0x9b59b6;

      if (gData.titles[nama])
        return interaction.reply({ content: `❌ Gelar **"${nama}"** sudah ada!`, ephemeral: true });

      gData.titles[nama] = { emoji, harga, warna, desc };
      saveGelar(gData);

      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(warna)
        .setTitle("✅ Gelar Ditambahkan!")
        .setDescription(`**${emoji} ${nama}** berhasil ditambahkan ke toko!\n💰 Harga: **${harga.toLocaleString()} koin**\n📝 Deskripsi: _${desc}_`)
      ], ephemeral: true });
    }

    // ── HAPUS (admin) ─────────────────────────────────────────────────────────
    if (sub === "hapus") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content: "❌ Butuh permission Manage Guild!", ephemeral: true });

      const nama = interaction.options.getString("nama");
      if (!gData.titles[nama])
        return interaction.reply({ content: `❌ Gelar **"${nama}"** tidak ada!`, ephemeral: true });

      delete gData.titles[nama];
      saveGelar(gData);

      return interaction.reply({ content: `✅ Gelar **"${nama}"** dihapus dari toko!`, ephemeral: true });
    }
  },
};

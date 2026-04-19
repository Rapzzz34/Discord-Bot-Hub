/**
 * ╔══════════════════════════════════════════╗
 * ║   AUTO SETUP SERVER DISCORD              ║
 * ║   Jalankan: node setup.js                ║
 * ║   Bot akan otomatis buat semua           ║
 * ║   channel, role, dan kategori!           ║
 * ╚══════════════════════════════════════════╝
 */

require("dotenv").config();
const { Client, GatewayIntentBits, PermissionFlagsBits, ChannelType } = require("discord.js");

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });

// ─── Konfigurasi Server Template ─────────────────────────
const SERVER_TEMPLATE = {
  roles: [
    { name: "👑 Owner",           color: "#FFD700", hoist: true, mentionable: false, position: 10 },
    { name: "⚙️ Admin",           color: "#FF4444", hoist: true, mentionable: true,  position: 9 },
    { name: "🛡️ Moderator",       color: "#FF6B35", hoist: true, mentionable: true,  position: 8 },
    { name: "🌟 Senior Member",   color: "#7289DA", hoist: true, mentionable: true,  position: 6 },
    { name: "⭐ Member Aktif",    color: "#5865F2", hoist: true, mentionable: false, position: 4 },
    { name: "🤖 Bot",             color: "#5865F2", hoist: true, mentionable: false, position: 3 },
    { name: "✅ Verified",        color: "#57F287", hoist: false, mentionable: false, position: 2 },
    { name: "👤 Member",          color: "#99AAB5", hoist: false, mentionable: false, position: 1 },
  ],
  categories: [
    {
      name: "📌 INFORMASI",
      channels: [
        { name: "📢│pengumuman",   type: ChannelType.GuildText,  topic: "Pengumuman resmi dari admin & moderator" },
        { name: "📜│rules",        type: ChannelType.GuildText,  topic: "Peraturan server yang wajib dipatuhi" },
        { name: "🎉│giveaway",     type: ChannelType.GuildText,  topic: "Info giveaway dan hadiah menarik" },
        { name: "📰│berita",       type: ChannelType.GuildText,  topic: "Update berita terkini" },
      ],
    },
    {
      name: "✅ VERIFIKASI",
      channels: [
        { name: "🔑│verifikasi",   type: ChannelType.GuildText,  topic: "Verifikasi diri untuk akses server" },
        { name: "👋│perkenalan",   type: ChannelType.GuildText,  topic: "Perkenalkan dirimu ke seluruh member" },
        { name: "🎭│pilih-role",   type: ChannelType.GuildText,  topic: "Pilih role yang kamu inginkan" },
      ],
    },
    {
      name: "💬 OBROLAN",
      channels: [
        { name: "💬│general",      type: ChannelType.GuildText,  topic: "Obrolan umum untuk semua member" },
        { name: "😂│meme",         type: ChannelType.GuildText,  topic: "Kirim meme lucu dan hiburan" },
        { name: "🖼️│media",        type: ChannelType.GuildText,  topic: "Share foto, video, dan konten menarik" },
        { name: "🌏│off-topic",    type: ChannelType.GuildText,  topic: "Topik apapun di luar kategori lain" },
      ],
    },
    {
      name: "🎵 MUSIK",
      channels: [
        { name: "🎵│music-bot",    type: ChannelType.GuildText,  topic: "Perintah bot musik — /play /skip /queue" },
        { name: "🎶│request-lagu", type: ChannelType.GuildText,  topic: "Request lagu favoritmu" },
        { name: "📻│playlist",     type: ChannelType.GuildText,  topic: "Share playlist favoritmu" },
      ],
    },
    {
      name: "🎮 GAMING",
      channels: [
        { name: "🎮│gaming-chat",  type: ChannelType.GuildText,  topic: "Obrolan seputar game favorit" },
        { name: "🔍│cari-squad",   type: ChannelType.GuildText,  topic: "Cari teman main bareng" },
        { name: "🏆│leaderboard",  type: ChannelType.GuildText,  topic: "Papan skor dan ranking member" },
      ],
    },
    {
      name: "🤝 KOMUNITAS",
      channels: [
        { name: "🎂│ulang-tahun",  type: ChannelType.GuildText,  topic: "Ucapkan selamat ulang tahun" },
        { name: "🌟│showcase",     type: ChannelType.GuildText,  topic: "Pamerkan karya dan achievement kamu" },
      ],
    },
    {
      name: "🔊 VOICE CHANNELS",
      channels: [
        { name: "🔊 General Voice",    type: ChannelType.GuildVoice },
        { name: "🎵 Music Lounge",     type: ChannelType.GuildVoice },
        { name: "🎮 Gaming Room 1",    type: ChannelType.GuildVoice },
        { name: "🎮 Gaming Room 2",    type: ChannelType.GuildVoice },
        { name: "📚 Study Room",       type: ChannelType.GuildVoice },
        { name: "🔒 Private Room",     type: ChannelType.GuildVoice },
      ],
    },
    {
      name: "⚙️ ADMIN ONLY",
      channels: [
        { name: "📋│admin-chat",   type: ChannelType.GuildText,  topic: "Diskusi internal admin & moderator" },
        { name: "📊│log-server",   type: ChannelType.GuildText,  topic: "Log aktivitas server otomatis" },
        { name: "🤖│bot-commands", type: ChannelType.GuildText,  topic: "Command bot khusus admin" },
      ],
    },
  ],
};

// ─── Fungsi Setup ─────────────────────────────────────────
async function setupServer(guild) {
  console.log(`\n🚀 Memulai setup server: ${guild.name}`);
  console.log("═".repeat(50));

  // 1. Buat Roles
  console.log("\n👑 Membuat roles...");
  const roleMap = {};
  for (const roleData of SERVER_TEMPLATE.roles) {
    try {
      const existing = guild.roles.cache.find((r) => r.name === roleData.name);
      if (existing) {
        console.log(`  ⏭️  Role sudah ada: ${roleData.name}`);
        roleMap[roleData.name] = existing;
      } else {
        const role = await guild.roles.create({
          name: roleData.name,
          color: roleData.color,
          hoist: roleData.hoist,
          mentionable: roleData.mentionable,
          reason: "Setup otomatis server",
        });
        roleMap[roleData.name] = role;
        console.log(`  ✅ Role dibuat: ${roleData.name}`);
      }
    } catch (err) {
      console.log(`  ❌ Gagal buat role ${roleData.name}: ${err.message}`);
    }
  }

  // 2. Buat Kategori & Channel
  console.log("\n📢 Membuat kategori & channel...");
  for (const category of SERVER_TEMPLATE.categories) {
    try {
      let cat = guild.channels.cache.find(
        (c) => c.name === category.name && c.type === ChannelType.GuildCategory
      );

      if (!cat) {
        cat = await guild.channels.create({
          name: category.name,
          type: ChannelType.GuildCategory,
          reason: "Setup otomatis server",
        });
        console.log(`\n  📁 Kategori dibuat: ${category.name}`);
      } else {
        console.log(`\n  ⏭️  Kategori sudah ada: ${category.name}`);
      }

      for (const ch of category.channels) {
        const existing = guild.channels.cache.find(
          (c) => c.name === ch.name && c.parentId === cat.id
        );

        if (existing) {
          console.log(`    ⏭️  Channel sudah ada: ${ch.name}`);
          continue;
        }

        const channelData = {
          name: ch.name,
          type: ch.type,
          parent: cat.id,
          reason: "Setup otomatis server",
        };
        if (ch.topic) channelData.topic = ch.topic;

        // Admin only permissions
        if (category.name === "⚙️ ADMIN ONLY") {
          channelData.permissionOverwrites = [
            { id: guild.roles.everyone, deny: [PermissionFlagsBits.ViewChannel] },
          ];
          const adminRole = roleMap["⚙️ Admin"];
          const modRole = roleMap["🛡️ Moderator"];
          if (adminRole) channelData.permissionOverwrites.push({ id: adminRole, allow: [PermissionFlagsBits.ViewChannel] });
          if (modRole) channelData.permissionOverwrites.push({ id: modRole, allow: [PermissionFlagsBits.ViewChannel] });
        }

        await guild.channels.create(channelData);
        console.log(`    ✅ Channel dibuat: ${ch.name}`);
      }
    } catch (err) {
      console.log(`  ❌ Error di kategori ${category.name}: ${err.message}`);
    }
  }

  // 3. Kirim pesan welcome ke #general
  console.log("\n✉️  Mengirim pesan selamat datang...");
  try {
    const generalChannel = guild.channels.cache.find(
      (c) => c.name === "💬│general"
    );
    if (generalChannel) {
      await generalChannel.send({
        embeds: [
          {
            color: 0x5865f2,
            title: "⚡ Server Berhasil Di-setup! ⚡",
            description:
              "🎉 **Selamat! Server Discord kamu sudah siap!**\n\n" +
              "Semua channel, kategori, dan role sudah dibuat secara otomatis.\n\n" +
              "**Langkah selanjutnya:**\n" +
              "1️⃣ Set role **👑 Owner** ke dirimu sendiri\n" +
              "2️⃣ Invite bot lain (MEE6, Carl-bot, dll)\n" +
              "3️⃣ Tulis peraturan di channel #📜│rules\n" +
              "4️⃣ Setup pesan welcome di channel #👋│perkenalan\n" +
              "5️⃣ Invite teman-temanmu!\n\n" +
              "Selamat membangun komunitas! 🚀",
            footer: { text: "Discord Bot Template by Replit" },
            timestamp: new Date().toISOString(),
          },
        ],
      });
    }
  } catch (err) {
    console.log(`  ❌ Gagal kirim pesan welcome: ${err.message}`);
  }

  console.log("\n" + "═".repeat(50));
  console.log("✅ SETUP SELESAI! Server kamu sudah siap digunakan!");
  console.log("═".repeat(50) + "\n");
  process.exit(0);
}

client.once("ready", async () => {
  console.log(`✅ Bot login sebagai: ${client.user.tag}`);
  const guildId = process.env.DISCORD_GUILD_ID;
  if (!guildId) {
    console.error("❌ DISCORD_GUILD_ID tidak diset di .env!");
    process.exit(1);
  }
  const guild = client.guilds.cache.get(guildId);
  if (!guild) {
    console.error("❌ Server tidak ditemukan! Pastikan bot sudah di-invite ke server.");
    process.exit(1);
  }
  await setupServer(guild);
});

client.login(process.env.DISCORD_TOKEN);

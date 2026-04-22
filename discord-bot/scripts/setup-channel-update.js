require("dotenv").config();
const { Client, GatewayIntentBits, EmbedBuilder, PermissionFlagsBits, ChannelType } = require("discord.js");

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const INFORMASI_CATEGORY_ID = "1495344648338673684"; // ✦  informasi
const GUILD_ID = process.env.DISCORD_GUILD_ID;

// ── Format log update ────────────────────────────────────────────────────────
// Tiap entry: { type, icon, label, color, tanggal, versi, changes[] }
// type: "buff" | "nerf" | "penyesuaian" | "baru" | "fix"
// changes: { emoji, teks }

const UPDATES = [
  {
    versi: "v1.2 — Drop Hadiah",
    tanggal: "22 April 2026",
    color: 0xed4245,
    entries: [
      {
        type: "nerf",
        label: "🔻 NERF — Drop Hadiah",
        items: [
          { e: "⏱️", t: "Interval drop: **3 jam** → **8–16 jam** (acak)" },
          { e: "💰", t: "Jumlah koin: **50–250** → **30–100 koin** per drop" },
          { e: "🎯", t: "Mekanik: auto-masuk ke user random → **tombol Klaim** (rebutan)" },
          { e: "⏰", t: "Tombol kadaluarsa dalam **60 detik** — tidak diklaim = hangus" },
        ],
        alasan: "Drop terlalu sering menyebabkan inflasi koin di server. Perubahan ini biar ekonomi server tetap sehat dan drop jadi lebih kompetitif & seru!",
      },
    ],
  },
];

// ── Icon per type ────────────────────────────────────────────────────────────
const TYPE_COLOR = {
  nerf:        0xed4245,
  buff:        0x57f287,
  penyesuaian: 0xfee75c,
  baru:        0x5865f2,
  fix:         0x95a5a6,
};
const TYPE_LABEL = {
  nerf:        "🔻 NERF",
  buff:        "🔺 BUFF",
  penyesuaian: "⚖️ PENYESUAIAN",
  baru:        "🆕 FITUR BARU",
  fix:         "🐛 BUG FIX",
};

client.once("ready", async () => {
  console.log(`✅ Bot login: ${client.user.tag}`);
  try {
    const guild = await client.guilds.fetch(GUILD_ID);

    // Cari atau buat channel update
    let ch = guild.channels.cache.find(c =>
      c.name.toLowerCase().replace(/[^a-z]/g,"").includes("updatebot") ||
      (c.name.toLowerCase().includes("update") && c.parentId === INFORMASI_CATEGORY_ID)
    );

    if (!ch) {
      ch = await guild.channels.create({
        name: "📋・update-bot",
        type: ChannelType.GuildText,
        parent: INFORMASI_CATEGORY_ID,
        topic: "Log perubahan bot — buff, nerf, penyesuaian, fitur baru, bug fix.",
        permissionOverwrites: [
          { id: guild.roles.everyone, deny: [PermissionFlagsBits.SendMessages] },
        ],
        position: 2,
      });
      console.log(`✅ Channel dibuat: #${ch.name}`);
    } else {
      console.log(`✅ Channel ditemukan: #${ch.name}`);
    }

    // Kirim header pinned
    const header = await ch.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle("📋  CHANGELOG — RAPP BOT")
          .setDescription(
            "Channel ini berisi semua update resmi bot **Rapp** — perubahan game, fitur baru, nerf/buff ekonomi, dan perbaikan bug.\n\n" +
            "**Legenda:**\n" +
            "> 🔺 **BUFF** — Sesuatu diperKUAT / ditambah\n" +
            "> 🔻 **NERF** — Sesuatu diPERLEMAH / dikurangi\n" +
            "> ⚖️ **PENYESUAIAN** — Rebalance/perubahan mekanik\n" +
            "> 🆕 **FITUR BARU** — Fitur/command baru ditambahkan\n" +
            "> 🐛 **BUG FIX** — Perbaikan error/bug\n\n" +
            "_Update terbaru selalu di bawah!_"
          )
          .setFooter({ text: "Rapp Bot — With Friends Server" })
      ]
    });
    try { await header.pin(); } catch {}

    // Kirim semua update
    for (const update of UPDATES) {
      // Header versi
      await ch.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x23272a)
            .setDescription(`📅 **${update.tanggal}** — \`${update.versi}\``)
        ]
      });

      for (const entry of update.entries) {
        const color = TYPE_COLOR[entry.type] || 0x5865f2;
        const label = entry.label || TYPE_LABEL[entry.type] || "📌 UPDATE";

        const itemsText = entry.items.map(i => `> ${i.e} ${i.t}`).join("\n");
        let desc = `${itemsText}`;
        if (entry.alasan) desc += `\n\n💬 **Alasan:** _${entry.alasan}_`;

        await ch.send({
          embeds: [
            new EmbedBuilder()
              .setColor(color)
              .setTitle(label)
              .setDescription(desc)
              .setTimestamp()
              .setFooter({ text: update.versi })
          ]
        });

        await new Promise(r => setTimeout(r, 500));
      }
    }

    console.log("✅ Semua update berhasil dikirim!");
    process.exit(0);
  } catch (e) {
    console.error("❌ Error:", e);
    process.exit(1);
  }
});

client.login(process.env.DISCORD_TOKEN);

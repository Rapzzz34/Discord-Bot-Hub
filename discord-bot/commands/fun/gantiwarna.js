const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname, "../../data/economy.json");

const WARNA_ROLE = [
  { nama:"🔴 Merah",        hex:"#FF4444", harga:100 },
  { nama:"🔵 Biru",         hex:"#4466FF", harga:100 },
  { nama:"🟢 Hijau",        hex:"#44FF66", harga:100 },
  { nama:"🟡 Kuning",       hex:"#FFDD44", harga:100 },
  { nama:"🟣 Ungu",         hex:"#AA44FF", harga:150 },
  { nama:"🩷 Pink",         hex:"#FF69B4", harga:150 },
  { nama:"🩵 Biru Muda",    hex:"#44DDFF", harga:150 },
  { nama:"🟠 Oranye",       hex:"#FF8844", harga:150 },
  { nama:"⚫ Hitam Elegan", hex:"#2C2F33", harga:200 },
  { nama:"⚪ Putih Bersih", hex:"#FFFFFF", harga:200 },
  { nama:"✨ Emas",         hex:"#FFD700", harga:350 },
  { nama:"💎 Diamond Blue", hex:"#00BFFF", harga:350 },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("gantiwarna")
    .setDescription("🎨 Ganti warna nama kamu — pilih langsung dari daftar!")
    .addStringOption(o => o
      .setName("warna")
      .setDescription("Pilih warna yang kamu mau")
      .setRequired(false)
      .addChoices(
        ...WARNA_ROLE.map(w => ({ name: `${w.nama} — ${w.harga} koin`, value: w.hex })),
        { name: "❌ Reset ke default (gratis)", value: "reset" }
      )
    ),

  async execute(interaction) {
    const uid    = interaction.user.id;
    const pilihan = interaction.options.getString("warna");

    // Kalau tidak pilih apa-apa → tampilkan daftar warna
    if (!pilihan) {
      const desc = WARNA_ROLE.map(w => `${w.nama} — **${w.harga} koin**`).join("\n");
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0xe91e63)
        .setTitle("🎨 Daftar Warna Nama")
        .setDescription(desc + "\n\n*Pakai `/gantiwarna warna:[pilih dari list]` untuk langsung ganti!*")
      ] });
    }

    // ── RESET ────────────────────────────────────────────────────────────────
    if (pilihan === "reset") {
      try {
        const member   = await interaction.guild.members.fetch(uid);
        const oldRoles = member.roles.cache.filter(r => r.name.startsWith("Warna:"));
        const sisanya  = member.roles.cache.filter(r => !r.name.startsWith("Warna:"));
        await member.roles.set([...sisanya.keys()]);
        return interaction.reply({ content: "✅ Warna nama direset ke default!", flags: 64 });
      } catch {
        return interaction.reply({ content: "❌ Gagal reset warna.", flags: 64 });
      }
    }

    // ── BELI / GANTI WARNA ────────────────────────────────────────────────────
    const warna = WARNA_ROLE.find(w => w.hex === pilihan);
    if (!warna) return interaction.reply({ content: "❌ Warna tidak valid!", flags: 64 });

    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA, "utf8")); } catch {}
    if (!econ[uid]) econ[uid] = { coins: 0 };

    if ((econ[uid].coins || 0) < warna.harga)
      return interaction.reply({ content: `❌ Butuh **${warna.harga} koin**! Kamu punya **${econ[uid].coins || 0}** koin.`, flags: 64 });

    try {
      const member = await interaction.guild.members.fetch(uid);

      // Cari / buat role warna
      let role = interaction.guild.roles.cache.find(r => r.name === `Warna:${warna.hex}`);
      if (!role) role = await interaction.guild.roles.create({ name: `Warna:${warna.hex}`, color: warna.hex, reason: "Warna nama member" });

      // Ganti atomik — hapus semua warna lama, tambah yang baru sekaligus
      const rolesLain = member.roles.cache.filter(r => !r.name.startsWith("Warna:"));
      await member.roles.set([...rolesLain.keys(), role.id]);

      econ[uid].coins -= warna.harga;
      fs.writeFileSync(EDATA, JSON.stringify(econ, null, 2));

      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(parseInt(warna.hex.replace("#", ""), 16))
        .setTitle("✅ Warna Nama Diubah!")
        .setDescription(`Nama kamu sekarang berwarna **${warna.nama}**!\n\n💸 -${warna.harga} koin | Saldo: **${econ[uid].coins.toLocaleString()} koin**`)
      ], flags: 64 });

    } catch (e) {
      return interaction.reply({ content: `❌ Bot tidak punya permission kelola role! (${e.message})`, flags: 64 });
    }
  },
};

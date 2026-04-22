require("dotenv").config();
const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");
const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const GUILD_ID = process.env.DISCORD_GUILD_ID;

client.once("ready", async () => {
  const guild = await client.guilds.fetch(GUILD_ID);
  const ch = guild.channels.cache.find(c => c.name.toLowerCase().includes("update-bot") || c.name.toLowerCase().includes("update"));
  if (!ch) { console.error("❌ Channel tidak ditemukan"); return process.exit(1); }

  await ch.send({ embeds: [new EmbedBuilder().setColor(0x23272a).setDescription("📅 **22 April 2026** — `v1.4 — Ekspansi Besar 50 Fitur`")] });

  await ch.send({ embeds: [new EmbedBuilder().setColor(0xf1c40f)
    .setTitle("🚀 UPDATE v1.4 — 50 FITUR BARU!")
    .setDescription("Update terbesar sepanjang sejarah bot **Rapp**! 50 fitur baru sekarang aktif!\n\n> _Total commands sekarang: **199 slash commands** — 100 guild + 99 global!_")
    .setTimestamp()
    .setFooter({ text: "v1.4 — Ekspansi Besar" })
  ]});

  await ch.send({ embeds: [new EmbedBuilder().setColor(0x2ecc71)
    .setTitle("💰 EKONOMI — 9 Fitur Baru")
    .setDescription(
      "> `/kerjasampingan` — Kerja sampingan berbeda setiap hari (cooldown 2 jam, upah 20-200 koin)\n" +
      "> `/saham` — Beli/jual/lihat saham fiktif server (harga fluktuatif ±10%)\n" +
      "> `/tokomember` — Pasar P2P — jual/beli item antar member\n" +
      "> `/cariloot` — Jelajahi area random, chance dapet koin/harta (cooldown 30 menit)\n" +
      "> `/heist` — Rampok bank bareng min 3 orang, bagi hasil!\n" +
      "> `/airdropadmin` — **[Admin]** Drop koin ke semua member aktif sekaligus\n" +
      "> `/gadai` — Gadai item untuk pinjam koin darurat (bunga 20%)\n" +
      "> `/riwayatkoin` — Lihat 10 riwayat transaksi koin terakhir\n" +
      "> `/pajaklihat` — Cek estimasi pajak mingguanmu\n\n" +
      "**BONUS:** `/daily` sekarang simpan streak otomatis! Bonus lebih besar (3hr +50, 7hr +200, 14hr +300, 30hr +500 koin!)"
    )
  ]});

  await ch.send({ embeds: [new EmbedBuilder().setColor(0x9b59b6)
    .setTitle("🎮 GAME BARU — 12 Game")
    .setDescription(
      "> `/tebakangka` — Tebak angka 1-100, bot kasih petunjuk lebih besar/kecil\n" +
      "> `/duoketik` — 1v1 typing race langsung, tantang siapapun!\n" +
      "> `/cerdascermat` — Kuis tim 2vs2, giliran menjawab soal\n" +
      "> `/mathbattle` — Adu cepat jawab matematika, 10 soal makin susah\n" +
      "> `/countryquiz` — Tebak negara dari ibukota/bendera/hint\n" +
      "> `/anagram` — Susun kata dari anagram acak, siapa cepat menang\n" +
      "> `/tebakwarna` — Bot kasih HEX code, tebak nama warnanya\n" +
      "> `/kartupas` — UNO versi mini! Skip, Reverse, Draw2 ada semua\n" +
      "> `/siapberani` — Soal susah: jawab benar +300, salah -80 koin!\n" +
      "> `/wordsearch` — Temukan kata tersembunyi di grid huruf acak\n" +
      "> `/tebaksuhu` — Bot kasih deskripsi cuaca, tebak suhu °C-nya\n" +
      "> `/mimikri` — Tiru gaya bicara orang lain, vote siapa paling mirip"
    )
  ]});

  await ch.send({ embeds: [new EmbedBuilder().setColor(0xff69b4)
    .setTitle("👥 SOSIAL — 9 Fitur + 2 Passive")
    .setDescription(
      "> `/pujian` — Kirim pujian anonim ke member lain lewat DM\n" +
      "> `/anonpesan` — Kirim pesan anonim ke channel (admin bisa lacak)\n" +
      "> `/pasanganhari` — Bot random pair dua member jadi bestie hari ini!\n" +
      "> `/votelagu` — Vote lagu yang mau diplay selanjutnya\n" +
      "> `/moodserver` — Poll mood server hari ini! Semua bisa ikut\n" +
      "> `/tandatangan` — Buat signature card aesthetic untuk profilmu\n" +
      "> `/reviewmember` — Kasih review & rating bintang ke member lain\n" +
      "> `/kolaborasi` — Buat/join proyek kolaborasi member\n" +
      "> `/captionfoto` — AI buatkan caption aesthetic untuk fotomu!\n\n" +
      "**🔕 PASSIVE (otomatis, tanpa command):**\n" +
      "> 👋 **Salam Baru** — Bot sambut member yang pertama kali ngobrol\n" +
      "> ⚡ **Auto-Slowmode** — Slowmode otomatis kalau flood terdeteksi (10+ pesan/10 detik)"
    )
  ]});

  await ch.send({ embeds: [new EmbedBuilder().setColor(0x3498db)
    .setTitle("🪪 PROFIL & ACHIEVEMENT — 6 Fitur")
    .setDescription(
      "> `/lencana` — Lihat semua badge/lencana yang dimiliki\n" +
      "> `/bio` — Set & lihat bio di kartu profil bot\n" +
      "> `/prestasi` — Lihat daftar achievement yang sudah dicapai\n" +
      "> `/rankcard` — Kartu rank lengkap dengan XP bar, level, stats\n" +
      "> `/gantiwarna` — Beli role warna nama dari toko (200-500 koin)\n" +
      "> `/koleksi` — Lihat koleksi item, gacha, saham, lencana semua di satu tempat"
    )
  ]});

  await ch.send({ embeds: [new EmbedBuilder().setColor(0x9b59b6)
    .setTitle("🤖 FUN & AI — 8 Fitur")
    .setDescription(
      "> `/zodiak` — Ramalan zodiak harian yang fun dan relatable!\n" +
      "> `/resep` — Sebutkan bahan, AI suggestkan resep masakan\n" +
      "> `/suratkinta` — AI tulis surat cinta (romantis/lucu/lebay/puitis)\n" +
      "> `/filosofi` — Kutipan filosofi + penjelasan bahasa gaul Indonesia\n" +
      "> `/cekvibe` — AI analisa vibes kamu dari 5 pesan terakhir\n" +
      "> `/namakarakter` — Generate nama karakter RPG/anime sesuai kepribadian\n" +
      "> `/debatai` — Debat 1v1 lawan AI, komunitas vote siapa menang\n" +
      "> `/ceritahoror` — AI generate cerita horor dengan twist mengejutkan!"
    )
  ]});

  await ch.send({ embeds: [new EmbedBuilder().setColor(0xed4245)
    .setTitle("🔧 ADMIN & MODERASI — 3 Fitur")
    .setDescription(
      "> `/slowmode` — **[Admin]** Set slowmode channel langsung tanpa buka settings\n" +
      "> `/lockchannel` — **[Admin]** Lock/unlock channel dengan command cepat\n" +
      "> `/warnlist` — **[Mod]** Lihat semua peringatan member dengan filter"
    )
    .setFooter({ text: "Rapp v1.4 — 50 fitur dalam satu batch! 🚀" })
  ]});

  console.log("✅ Update v1.4 diposting!");
  process.exit(0);
});

client.login(process.env.DISCORD_TOKEN);

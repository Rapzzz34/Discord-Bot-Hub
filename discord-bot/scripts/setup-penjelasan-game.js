require("dotenv").config();
const { Client, GatewayIntentBits, EmbedBuilder, PermissionFlagsBits, ChannelType } = require("discord.js");

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const GAMING_CATEGORY_ID = "1495344664893460492"; // ✦  gaming
const GUILD_ID = process.env.DISCORD_GUILD_ID;

const GAME_CATEGORIES = [
  {
    title: "🃏  GAME SANTAI",
    color: 0x5865f2,
    games: [
      { name: "/coinflip", desc: "Lempar koin — tebak kepala atau ekor! Taruhan koin server." },
      { name: "/dadu", desc: "Lempar dadu biasa atau taruhan — bisa 1v1 lawan user lain." },
      { name: "/suit", desc: "Gunting-Batu-Kertas klasik vs bot, atau adu 1v1 lawan teman." },
      { name: "/slot", desc: "Main mesin slot! Coba peruntunganmu dan menangkan koin jackpot." },
      { name: "/lotre", desc: "Beli tiket lotre, tunggu result — hadiah terbesar buat pemenang!" },
      { name: "/blackjack", desc: "Main blackjack vs dealer bot. Coba dapetin angka 21!" },
      { name: "/gacha", desc: "Gacha karakter random dengan berbagai rarity — kumpulin semua!" },
    ],
  },
  {
    title: "🧠  GAME TEBAK-TEBAKAN",
    color: 0xf5a623,
    games: [
      { name: "/tebakfilm", desc: "Tebak judul film atau anime dari rangkaian emoji! 8 soal, siapa paling cepat!" },
      { name: "/tebaksuara", desc: "Dengarkan deskripsi suara hewan lalu tebak hewannya — bisa rame-rame!" },
      { name: "/tebakemoji", desc: "Tebak kata/frasa dari emoji-emoji yang dikasih bot." },
      { name: "/tebaklirik", desc: "Bot kasih penggalan lirik lagu — tebak judulnya! 10 soal." },
      { name: "/tebakbendera", desc: "Tebak negara dari bendera emoji yang ditampilkan bot." },
      { name: "/tebakangka", desc: "🆕 Tebak angka 1-100 (atau custom)! Bot kasih petunjuk lebih besar/kecil tiap tebakan. Min 2 pemain." },
      { name: "/tebakwarna", desc: "🆕 Bot kasih kode HEX warna — tebak nama warnanya! 8 soal, lihat warna di embed." },
      { name: "/tebaksuhu", desc: "🆕 Bot kasih deskripsi situasi (contoh: 'dalam kulkas') — tebak berapa °C-nya! Toleransi ±beberapa derajat." },
      { name: "/countryquiz", desc: "🆕 Tebak negara dari ibukota, bendera emoji, atau hint. 10 soal bergantian. Min 2 pemain." },
      { name: "/hangman", desc: "Tebak kata huruf per huruf sebelum gambar gantungan lengkap!" },
      { name: "/wordle", desc: "Tebak kata 5 huruf dalam 6 percobaan — kode warna hijau/kuning/abu." },
      { name: "/numberle", desc: "Versi Wordle tapi angka — tebak kode 4 digit dalam beberapa coba." },
      { name: "/kuiscepat", desc: "Kuis pengetahuan umum cepat — siapa duluan jawab, dia menang poin!" },
      { name: "/triviabattle", desc: "10 soal trivia di-battle bareng teman — skor akumulasi siapa tertinggi?" },
    ],
  },
  {
    title: "🗣️  GAME NGOBROL & SOSIAL",
    color: 0xff69b4,
    games: [
      { name: "/nhie", desc: "**Never Have I Ever** — bot kasih pernyataan, semua jujur ngaku atau nggak. Min 2 pemain." },
      { name: "/truthordare", desc: "**Truth or Dare** giliran bergilir — pilih Truth dapat pertanyaan, Dare dapat tantangan!" },
      { name: "/siapaygpaling", desc: "Bot kasih kalimat 'siapa yang paling...' — semua vote anggota mana yang paling sesuai!" },
      { name: "/rolet", desc: "Putar roda roulette — siapa kena jarum dapat pertanyaan/tantangan random!" },
      { name: "/ceritaberantai", desc: "Bikin cerita bareng — setiap orang nambah 1 kalimat, hasilnya sering kocak!" },
      { name: "/detektifkata", desc: "Satu orang dapat kata berbeda dari yang lain — cari siapa si mata-mata!" },
      { name: "/mimikri", desc: "🆕 Tiru gaya bicara member lain! Semua nulis jawaban sesuai target, lalu vote siapa yang paling mirip. Min 3 pemain." },
    ],
  },
  {
    title: "✍️  GAME KATA & BAHASA",
    color: 0x2ecc71,
    games: [
      { name: "/sambungkata", desc: "Sambung kata — kata berikut harus dimulai huruf terakhir kata sebelumnya! Tiap giliran 15 detik." },
      { name: "/katatabu", desc: "Jelaskan kata tanpa menyebut kata-kata terlarang — teman harus tebak!" },
      { name: "/akordkata", desc: "Sambung kata yang masih nyambung secara makna — jangan salah jalur!" },
      { name: "/susunkata", desc: "Bot kasih huruf acak — siapa paling cepat susun jadi kata yang benar!" },
      { name: "/katakilat", desc: "Sebut kata sesuai kategori secepat mungkin — yang lambat gugur!" },
      { name: "/balapketik", desc: "Ketik kalimat yang muncul sepersangit mungkin — siapa paling cepat & akurat!" },
      { name: "/anagram", desc: "🆕 Huruf-huruf diacak — siapa duluan bisa susun jadi kata yang benar? 8 soal, makin seru makin cepet!" },
      { name: "/wordsearch", desc: "🆕 Temukan kata tersembunyi di grid huruf acak! Ketik kata yang kamu temukan di chat. 5 kata per ronde." },
    ],
  },
  {
    title: "🎮  GAME STRATEGI & AKSI",
    color: 0xe74c3c,
    games: [
      { name: "/kolom", desc: "**Connect Four** — susun 4 keping warnamu secara horizontal/vertikal/diagonal duluan!" },
      { name: "/tictactoe", desc: "Tic-Tac-Toe klasik 3x3 — X vs O, siapa duluan bikin garis 3!" },
      { name: "/duel", desc: "Duel 1v1 lawan teman — tantang, terima, dan serang bergantian!" },
      { name: "/rpstournament", desc: "**Turnamen Suit** — semua pemain adu suit, yang menang maju ke babak berikutnya!" },
      { name: "/ulartangga", desc: "Ular Tangga digital — lempar dadu, naik tangga, jangan kena ular!" },
      { name: "/rebut", desc: "Tombol muncul tiba-tiba — klik paling cepat dan rebut koin dari pemain lain!" },
      { name: "/pompom", desc: "Hitung 1,2,POM,4,5,POM,7... Yang salah gugur! Makin cepat makin susah!" },
      { name: "/bomwaktu", desc: "**Hot Potato** — oper bom ke orang lain sebelum waktu habis dan meledak di tanganmu!" },
      { name: "/cerdascermat", desc: "🆕 **Cerdas Cermat 2vs2!** Tim A vs Tim B, giliran jawab soal pengetahuan umum. 10 soal, skor tertinggi menang!" },
      { name: "/siapberani", desc: "🆕 **Siapa Berani?** Bot kasih soal super susah — jawab benar **+300 koin**, salah **-80 koin**! Berani coba?" },
      { name: "/kartupas", desc: "🆕 **UNO versi mini!** Ada kartu Skip, Reverse, Draw 2. Habiskan semua kartu duluan untuk menang. Max 4 pemain." },
    ],
  },
  {
    title: "🐺  GAME PERAN (MABAR BESAR)",
    color: 0x9b59b6,
    games: [
      { name: "/mafia", desc: "**Game Mafia** — Warga vs Mafia. Mafia bunuh warga tiap malam, warga vote eksekusi tiap siang. Min 4 pemain." },
      { name: "/werewolf", desc: "**Werewolf** — versi lebih kompleks dengan role: Werewolf, Dokter, Penyihir, Peramal, dll. Min 4 pemain." },
      { name: "/dungeon", desc: "**Dungeon RPG** — jelajahi dungeon bareng, lawan monster, dan kumpulkan loot sebagai tim!" },
    ],
  },
  {
    title: "⚡  GAME CEPAT & REFLEKS",
    color: 0x1abc9c,
    games: [
      { name: "/cepatan", desc: "Bot kasih soal matematika/teka-teki — siapa duluan jawab menang!" },
      { name: "/balapketik", desc: "Balapan ketik — teks yang sama, siapa paling cepat & tepat!" },
      { name: "/rebut", desc: "Tombol dadakan — refleks siapa yang paling kenceng?" },
      { name: "/mathbattle", desc: "🆕 **Math Battle!** 10 soal matematika makin susah per level — siapa paling cepat jawab menang poin! Min 2 pemain." },
      { name: "/duoketik", desc: "🆕 **1v1 Typing Race!** Tantang satu orang langsung — ketik kalimat yang sama, siapa paling cepat & akurat menang!" },
    ],
  },
];

const TIPS_UMUM = [
  "Semua game pakai tombol **✋ Ikut!** — ga perlu ketik apapun untuk join",
  "Host tekan **▶️ Mulai** setelah cukup pemain bergabung",
  "Min 2 pemain untuk game multiplayer, kecuali game solo (blackjack, slot, dll)",
  "Game bisa dimainkan di channel manapun yang diizinkan bot",
  "Beberapa game punya taruhan koin server — jaga saldo kamu!",
  "Gunakan `/saldo` untuk cek koin dan `/daily` untuk klaim hadiah harian",
];

client.once("ready", async () => {
  console.log(`✅ Bot login sebagai ${client.user.tag}`);

  try {
    const guild = await client.guilds.fetch(GUILD_ID);

    // Cari channel 'penjelasan-game' atau buat baru
    let channel = guild.channels.cache.find(c =>
      c.name.toLowerCase().replace(/[^a-z0-9]/g, "").includes("penjelasangame") ||
      c.name.toLowerCase().includes("penjelasan") && c.name.toLowerCase().includes("game")
    );

    if (!channel) {
      console.log("📁 Channel penjelasan-game tidak ditemukan, membuat baru...");
      channel = await guild.channels.create({
        name: "📖・penjelasan-game",
        type: ChannelType.GuildText,
        parent: GAMING_CATEGORY_ID,
        topic: "Panduan lengkap semua game yang tersedia di server ini! 🎮",
        permissionOverwrites: [
          { id: guild.roles.everyone, deny: [PermissionFlagsBits.SendMessages] },
        ],
      });
      console.log(`✅ Channel dibuat: #${channel.name}`);
    } else {
      console.log(`✅ Channel ditemukan: #${channel.name}`);
      // Hapus pesan lama
      const fetched = await channel.messages.fetch({ limit: 100 });
      if (fetched.size > 0) {
        await channel.bulkDelete(fetched);
        console.log(`🗑️ Hapus ${fetched.size} pesan lama`);
      }
    }

    // Header utama
    await channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle("🎮  PANDUAN GAME — WITH FRIENDS SERVER")
          .setDescription(
            "Selamat datang di pusat info game!\n" +
            "Di sini kamu bisa lihat **semua game** yang tersedia di server ini beserta cara mainnya.\n\n" +
            "**Cara main umum:**\n" +
            TIPS_UMUM.map(t => `> ✦ ${t}`).join("\n")
          )
          .setImage("https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExcDZ4dnN4NzJ6ejlhN2NkZm9jY3Z0MWsxcGM2MGl5cjF1amxvbWh6eCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3ohs4BSacFKI88bpqU/giphy.gif")
          .setFooter({ text: "Scroll ke bawah untuk lihat semua kategori game! 👇" })
      ]
    });

    // Kirim setiap kategori
    for (const cat of GAME_CATEGORIES) {
      const desc = cat.games.map(g => `**${g.name}**\n${g.desc}`).join("\n\n");
      await channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(cat.color)
            .setTitle(cat.title)
            .setDescription(desc)
        ]
      });
      await new Promise(r => setTimeout(r, 600));
    }

    // Footer / penutup
    await channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0xffd700)
          .setTitle("💡  Tips & Trik")
          .setDescription(
            "**Koin & Ekonomi:**\n" +
            "> `/daily` — Klaim koin harian gratis\n" +
            "> `/saldo` — Cek saldo koinmu\n" +
            "> `/kerja` — Kerja untuk dapat koin\n" +
            "> `/leaderboard` — Siapa sultan server?\n\n" +
            "**XP & Level:**\n" +
            "> Aktif ngobrol dan main game = naik level\n" +
            "> `/profil` — Lihat XP dan levelmu\n" +
            "> `/statistik` — Statistik lengkap servermu\n\n" +
            "**Butuh bantuan?**\n" +
            "> Ketik `/help` untuk lihat semua command\n" +
            "> Tanya di <#1495344656521625710> jika ada pertanyaan!"
          )
          .setFooter({ text: "Have fun! 🎉 — Rapp Bot" })
          .setTimestamp()
      ]
    });

    console.log("✅ Semua embed penjelasan game berhasil dikirim!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error:", err);
    process.exit(1);
  }
});

client.login(process.env.DISCORD_TOKEN);

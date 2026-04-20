require("dotenv").config();
const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");

const CHANNEL_ID = "1495344685978484918";

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once("ready", async () => {
  console.log("✅ Bot ready, mengirim pengumuman...");
  const channel = await client.channels.fetch(CHANNEL_ID);
  if (!channel) { console.log("❌ Channel tidak ditemukan!"); client.destroy(); return; }

  const embeds = [
    new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle("🤖 RAPP BOT — DAFTAR LENGKAP COMMAND")
      .setDescription("Halo semuanya! Ini daftar **semua command** yang bisa dipake di server.\nTinggal ketik **/** terus pilih commandnya ya!")
      .setFooter({ text: "Rapp Bot • With Friends Server" })
      .setTimestamp(),

    new EmbedBuilder()
      .setColor(0xFFD700)
      .setTitle("💰 EKONOMI & KEUANGAN")
      .setDescription(
        "💵 **/daily** — Ambil koin harian\n" +
        "💼 **/kerja** — Kerja buat dapetin koin\n" +
        "💰 **/saldo** — Cek saldo koin lo\n" +
        "🏦 **/bank** — Simpan/ambil koin di bank\n" +
        "📈 **/investasi** — Investasi koin (untung/rugi)\n" +
        "🛒 **/shop** — Lihat toko item\n" +
        "🛍️ **/beli** — Beli item dari toko\n" +
        "🤲 **/minta** — Minta koin ke orang lain\n" +
        "💸 **/donasi** — Donasi koin ke member lain\n" +
        "🎁 **/rampok** — Coba rampok koin orang\n" +
        "🏠 **/properti** — Beli properti buat passive income\n" +
        "💳 **/pinjam** — Pinjam koin (ada bunganya!)\n" +
        "🛡️ **/asuransi** — Lindungi koin dari rampok\n" +
        "🎯 **/bounty** — Pasang/bayar bounty ke orang\n" +
        "🌑 **/pasargelap** — Beli item ilegal risiko tinggi\n" +
        "🏛️ **/koperasi** — Tabung bareng, bunga lebih gede\n" +
        "🔨 **/lelang** — Lelang item ke member lain\n" +
        "🎒 **/class** — Pilih class karakter lo\n" +
        "📊 **/leaderboard** — Top koin di server\n" +
        "👤 **/profil** — Lihat profil & stats lo"
      ),

    new EmbedBuilder()
      .setColor(0x57F287)
      .setTitle("🎮 GAMES")
      .setDescription(
        "⚔️ **/duel** — Duel 1v1 sama orang lain\n" +
        "🔗 **/sambungkata** — Sambung kata bareng\n" +
        "⚡ **/cepatan** — Siapa paling cepet jawab\n" +
        "🏳️ **/tebakbendera** — Tebak bendera negara\n" +
        "🎰 **/gacha** — Gacha item langka\n" +
        "🔢 **/numberle** — Tebak angka ala Wordle\n" +
        "🧠 **/kuiscepat** — Kuis cepat rebutan jawab\n" +
        "🎟️ **/lotre** — Beli tiket lotre mingguan\n" +
        "🃏 **/blackjack** — Main blackjack vs bot\n" +
        "🎰 **/slot** — Main slot machine\n" +
        "🎲 **/dadu** — Lempar dadu\n" +
        "🪄 **/dungeon** — Masuk dungeon & battle monster\n" +
        "🐺 **/werewolf** — Main werewolf ala among us\n" +
        "🕵️ **/mafia** — Main mafia bersama\n" +
        "✊ **/suit** — Suit (gunting batu kertas)\n" +
        "🔤 **/wordle** — Tebak kata ala Wordle\n" +
        "❌ **/tictactoe** — Main tic-tac-toe\n" +
        "💀 **/hangman** — Tebak kata sebelum digantung\n" +
        "🎯 **/dare** — Tantang orang lain"
      ),

    new EmbedBuilder()
      .setColor(0xEB459E)
      .setTitle("😄 FUN & SOSIAL")
      .setDescription(
        "💕 **/ship** — Ship dua orang, berapa %?\n" +
        "💍 **/nikah** — Nikahan virtual sama member\n" +
        "🐾 **/pet** — Adopsi & rawat pet virtual\n" +
        "😍 **/crush** — Ungkapin perasaan ke seseorang\n" +
        "📅 **/anniversary** — Cek anniversary bareng member\n" +
        "😂 **/roastme** — Minta di-roast sama AI\n" +
        "🥊 **/roastbattle** — Battle roast 1v1\n" +
        "💌 **/confess** — Kirim confess anonim\n" +
        "💬 **/ceritabareng** — Bikin cerita bareng anggota server\n" +
        "😤 **/mood** — Set mood hari ini\n" +
        "🗞️ **/gosip** — Sebar gosip (fiktif) tentang seseorang\n" +
        "🎯 **/daredare** — Dare ke orang lain\n" +
        "💬 **/quotebattle** — Battle quote vs member lain\n" +
        "😍 **/gombal** — Dapetin gombal receh\n" +
        "🗣️ **/debat** — Debat topik absurd sama AI\n" +
        "🎭 **/kepribadian** — Tes kepribadian unik\n" +
        "🔮 **/ramalan** — Ramalan nasib hari ini\n" +
        "🎱 **/8ball** — Tanya nasib ke 8ball"
      ),

    new EmbedBuilder()
      .setColor(0x9B59B6)
      .setTitle("🤖 AI POWERED")
      .setDescription(
        "💭 **/ai** — Chat bebas sama AI\n" +
        "😭 **/curhat** — Curhat ke AI, dia dengerin\n" +
        "✍️ **/puisi** — Minta AI buatin puisi\n" +
        "👻 **/ceritaseram** — Minta AI ceritain horror\n" +
        "🔍 **/analisanama** — AI analisis kepribadian dari nama\n" +
        "😂 **/jokes** — Minta jokes receh dari AI\n" +
        "🔮 **/prediksi** — AI prediksi masa depan lo\n" +
        "🧙 **/karakterrpg** — AI bikin karakter RPG lo\n" +
        "🎯 **/usernameai** — AI bikin username keren\n" +
        "💡 **/visimisi** — AI bikin visi misi hidup lo\n" +
        "🎵 **/bikinlagu** — AI bikin lirik lagu\n" +
        "📸 **/caption** — AI bikin caption foto\n" +
        "💻 **/kodereview** — AI review kode program\n" +
        "🌐 **/tanyagambar** — Tanya sesuatu dari gambar/foto\n" +
        "🎓 **/tutor** — Minta AI jelasin topik apapun\n" +
        "📖 **/cerita** — Minta AI bikin cerita pendek"
      ),

    new EmbedBuilder()
      .setColor(0x1ABC9C)
      .setTitle("🔧 UTILITY")
      .setDescription(
        "🌤️ **/cuaca** — Cek cuaca kota manapun\n" +
        "💱 **/kurs** — Cek kurs mata uang\n" +
        "🕌 **/jadwalsholat** — Cek jadwal sholat kota lo\n" +
        "📔 **/jurnal** — Tulis jurnal harian pribadi\n" +
        "🌍 **/timeworld** — Cek waktu di berbagai kota dunia\n" +
        "💧 **/minum** — Reminder minum air\n" +
        "🔢 **/counter** — Counter custom untuk apapun\n" +
        "🏆 **/top** — Top member berdasarkan berbagai stat\n" +
        "📊 **/statistik** — Statistik lengkap server\n" +
        "📋 **/backupconfig** — Backup/restore setting bot\n" +
        "📊 **/poll** — Buat polling\n" +
        "⏰ **/remind** — Set reminder\n" +
        "🎉 **/giveaway** — Buat giveaway\n" +
        "🌍 **/translate** — Translate teks ke bahasa lain\n" +
        "🧮 **/kalkulator** — Kalkulator\n" +
        "🎂 **/ultah** — Set tanggal ulang tahun\n" +
        "💤 **/afk** — Set status AFK\n" +
        "🎯 **/misi** — Lihat & kerjain misi harian\n" +
        "🎁 **/quote** — Quote inspirasi\n" +
        "🎪 **/event** — Buat event server\n" +
        "🎫 **/tiket** — Buat tiket support"
      ),

    new EmbedBuilder()
      .setColor(0xE74C3C)
      .setTitle("🛡️ MODERASI & ADMIN")
      .setDescription(
        "🔨 **/ban** — Ban member\n" +
        "👢 **/kick** — Kick member\n" +
        "🔇 **/mute** — Mute member\n" +
        "⚠️ **/warn** — Beri peringatan ke member\n" +
        "🧹 **/clear** — Hapus pesan massal\n" +
        "🎭 **/autorole** — Auto kasih role ke member baru\n" +
        "📈 **/levelrole** — Role otomatis berdasarkan level\n" +
        "🛍️ **/tokorole** — Role yang bisa dibeli pakai koin\n" +
        "📣 **/setgame** — Set game status bot\n" +
        "👋 **/setwelcome** — Set pesan selamat datang\n" +
        "💬 **/setconfess** — Set channel confess\n" +
        "💪 **/motivasi** — Kirim motivasi harian otomatis\n" +
        "📌 **/sticky** — Pesan sticky di channel\n" +
        "🔄 **/reaksi** — Reaction roles otomatis\n" +
        "📜 **/rules** — Post rules server\n" +
        "🚫 **/antiinvite** — Blokir invite link\n" +
        "🤖 **/automod** — Moderasi otomatis\n" +
        "📊 **/statschannel** — Channel statistik otomatis\n" +
        "📋 **/logchannel** — Set channel log"
      )
      .setFooter({ text: "Total: 132 command tersedia • Ketik / untuk mulai!" }),
  ];

  for (const embed of embeds) {
    await channel.send({ embeds: [embed] });
    await new Promise(r => setTimeout(r, 600));
  }

  console.log("✅ Pengumuman berhasil dikirim ke #bot-commands!");
  client.destroy();
});

client.login(process.env.DISCORD_TOKEN);

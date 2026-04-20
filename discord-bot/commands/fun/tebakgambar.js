const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require("discord.js");
const { addCoins } = require("../../utils/economy");
const https = require("https");
const http  = require("http");

function downloadImage(url) {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith("https") ? https : http;
    proto.get(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; DiscordBot)" } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return downloadImage(res.headers.location).then(resolve).catch(reject);
      }
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end", () => resolve(Buffer.concat(chunks)));
      res.on("error", reject);
    }).on("error", reject);
  });
}

const SOAL = {
  bendera: [
    { url: "https://flagcdn.com/w320/id.png",  jawaban: ["indonesia"],           nama: "Indonesia",       hint: "Negara kita sendiri 🏝️" },
    { url: "https://flagcdn.com/w320/jp.png",  jawaban: ["jepang", "japan"],     nama: "Jepang",          hint: "Negeri sakura 🌸" },
    { url: "https://flagcdn.com/w320/us.png",  jawaban: ["amerika", "usa", "united states", "as"], nama: "Amerika Serikat", hint: "Negara adidaya 🦅" },
    { url: "https://flagcdn.com/w320/br.png",  jawaban: ["brazil", "brasil"],    nama: "Brazil",          hint: "Surganya sepakbola ⚽" },
    { url: "https://flagcdn.com/w320/fr.png",  jawaban: ["perancis", "prancis", "france"], nama: "Prancis", hint: "Negara menara Eiffel 🗼" },
    { url: "https://flagcdn.com/w320/de.png",  jawaban: ["jerman", "germany"],   nama: "Jerman",          hint: "Penghasil mobil mewah 🚗" },
    { url: "https://flagcdn.com/w320/gb.png",  jawaban: ["inggris", "uk", "england", "britain"], nama: "Inggris", hint: "Negara Ratu & Big Ben 👑" },
    { url: "https://flagcdn.com/w320/cn.png",  jawaban: ["china", "cina", "tiongkok"], nama: "China", hint: "Tembok Raksasa ada di sini 🧱" },
    { url: "https://flagcdn.com/w320/kr.png",  jawaban: ["korea selatan", "korea", "south korea"], nama: "Korea Selatan", hint: "K-Pop & K-Drama 🎤" },
    { url: "https://flagcdn.com/w320/au.png",  jawaban: ["australia"],           nama: "Australia",       hint: "Negara kanguru 🦘" },
    { url: "https://flagcdn.com/w320/ca.png",  jawaban: ["kanada", "canada"],    nama: "Kanada",          hint: "Daun maple 🍁" },
    { url: "https://flagcdn.com/w320/in.png",  jawaban: ["india"],               nama: "India",           hint: "Negara Taj Mahal 🕌" },
    { url: "https://flagcdn.com/w320/mx.png",  jawaban: ["meksiko", "mexico"],   nama: "Meksiko",         hint: "Negara taco 🌮" },
    { url: "https://flagcdn.com/w320/it.png",  jawaban: ["italia", "italy"],     nama: "Italia",          hint: "Pizza & pasta aslinya dari sini 🍕" },
    { url: "https://flagcdn.com/w320/es.png",  jawaban: ["spanyol", "spain"],    nama: "Spanyol",         hint: "Matador & flamenco 🐂" },
    { url: "https://flagcdn.com/w320/th.png",  jawaban: ["thailand"],            nama: "Thailand",        hint: "Negeri Gajah Putih 🐘" },
    { url: "https://flagcdn.com/w320/my.png",  jawaban: ["malaysia"],            nama: "Malaysia",        hint: "Tetangga dekat Indonesia 🌙" },
    { url: "https://flagcdn.com/w320/sg.png",  jawaban: ["singapura", "singapore"], nama: "Singapura",   hint: "Negara singa 🦁" },
    { url: "https://flagcdn.com/w320/ph.png",  jawaban: ["filipina", "philippines"], nama: "Filipina",   hint: "Negara kepulauan tetangga 🏄" },
    { url: "https://flagcdn.com/w320/sa.png",  jawaban: ["arab saudi", "saudi arabia", "arab"], nama: "Arab Saudi", hint: "Kota Mekkah ada di sini 🕋" },
    { url: "https://flagcdn.com/w320/eg.png",  jawaban: ["mesir", "egypt"],      nama: "Mesir",           hint: "Piramida & Sphinx 🏺" },
    { url: "https://flagcdn.com/w320/ng.png",  jawaban: ["nigeria"],             nama: "Nigeria",         hint: "Negara terbesar di Afrika 🌍" },
    { url: "https://flagcdn.com/w320/ru.png",  jawaban: ["rusia", "russia"],     nama: "Rusia",           hint: "Negara terluas di dunia ❄️" },
    { url: "https://flagcdn.com/w320/ar.png",  jawaban: ["argentina"],           nama: "Argentina",       hint: "Tanah Messi 🐐" },
    { url: "https://flagcdn.com/w320/pt.png",  jawaban: ["portugal"],            nama: "Portugal",        hint: "Tanah Ronaldo & pastel de nata ⚽" },
    { url: "https://flagcdn.com/w320/nl.png",  jawaban: ["belanda", "netherlands", "holland"], nama: "Belanda", hint: "Kincir angin & bunga tulip 🌷" },
    { url: "https://flagcdn.com/w320/tr.png",  jawaban: ["turki", "turkey"],     nama: "Turki",           hint: "Balon udara Cappadocia 🎈" },
    { url: "https://flagcdn.com/w320/pk.png",  jawaban: ["pakistan"],            nama: "Pakistan",        hint: "Tetangga India di barat 🌙" },
    { url: "https://flagcdn.com/w320/vn.png",  jawaban: ["vietnam"],             nama: "Vietnam",         hint: "Bintang kuning latar merah 🌟" },
    { url: "https://flagcdn.com/w320/za.png",  jawaban: ["afrika selatan", "south africa"], nama: "Afrika Selatan", hint: "Bendera pelangi keberagaman 🌈" },
  ],
  hewan: [
    { url: "https://upload.wikimedia.org/wikipedia/commons/3/3a/Cat03.jpg",                                          jawaban: ["kucing", "cat"],         nama: "Kucing",   hint: "Hewan peliharaan favorit 🐱",     hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/2/26/YellowLabradorLooking_new.jpg",                      jawaban: ["anjing", "dog"],          nama: "Anjing",   hint: "Sahabat setia manusia 🐶",         hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/f/fe/Giant_Panda_in_Beijing_Zoo_1.jpg",                   jawaban: ["panda"],                  nama: "Panda",    hint: "Hitam putih, lambang WWF 🐼",     hadiah: 40 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/7/73/Lion_waiting_in_Namibia.jpg",                        jawaban: ["singa", "lion"],          nama: "Singa",    hint: "Raja hutan 🦁",                    hadiah: 40 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/1/1c/Elephant_at_Corbett_wildlife_sanctuary.jpg",         jawaban: ["gajah", "elephant"],      nama: "Gajah",    hint: "Hewan darat terbesar 🐘",          hadiah: 40 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/d/d9/Collage_of_Nine_Dogs.jpg",                           jawaban: ["anjing", "dog"],          nama: "Anjing",   hint: "Hewan peliharaan 🐕",              hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/4/4d/Cat_November_2010-1a.jpg",                           jawaban: ["kucing", "cat"],          nama: "Kucing",   hint: "Hewan berkumis 🐱",                hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/a/a7/Camponotus_flavomarginatus_ant.jpg",                 jawaban: ["semut", "ant"],           nama: "Semut",    hint: "Hewan kecil tapi kuat 🐜",         hadiah: 60 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/1/1b/Komodo_dragon_in_singapore_zoo.jpg",                 jawaban: ["komodo"],                 nama: "Komodo",   hint: "Hewan reptil asli Indonesia 🦎",  hadiah: 70 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/9/9a/Gull_portrait_ca_usa.jpg",                           jawaban: ["burung", "camar", "bird"],nama: "Burung Camar", hint: "Burung pantai 🐦",          hadiah: 50 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/0/08/Hausziege_04.jpg",                                   jawaban: ["kambing", "goat"],        nama: "Kambing",  hint: "Hewan ternak suka rumput 🐐",      hadiah: 35 },
  ],
  makanan: [
    { url: "https://upload.wikimedia.org/wikipedia/commons/a/a3/Eq_it-na_pizza-margherita_sep2005_sml.jpg",          jawaban: ["pizza"],                  nama: "Pizza",         hint: "Bundar, ada keju & saus tomat 🍕",   hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/3/3a/Spaghetti_bolognese_%28hozinja%29.jpg",              jawaban: ["spaghetti", "pasta"],     nama: "Spaghetti",     hint: "Mie panjang asal Italia 🍝",          hadiah: 40 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/4/4d/Chocolate_chip_cookies_-_kimberlykv.jpg",            jawaban: ["cookies", "kue", "cookie"], nama: "Cookies",    hint: "Cemilan manis renyah 🍪",              hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/3/3f/Biryani_at_its_best.jpg",                            jawaban: ["biryani", "nasi"],        nama: "Nasi Biryani",  hint: "Nasi rempah dari Asia Selatan 🍛",   hadiah: 50 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/4/45/A_small_cup_of_coffee.JPG",                          jawaban: ["kopi", "coffee"],         nama: "Kopi",          hint: "Minuman panas favorit pagi hari ☕",   hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/1/15/Red_Apple.jpg",                                      jawaban: ["apel", "apple"],          nama: "Apel",          hint: "Buah merah, satu sehari bikin sehat 🍎", hadiah: 25 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/9/90/Hapus_Mango.jpg",                                    jawaban: ["mangga", "mango"],        nama: "Mangga",        hint: "Buah tropis raja buah 🥭",             hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/b/b5/Chocolate_mousse_cake_2.jpg",                        jawaban: ["kue", "cake", "coklat"],  nama: "Kue Coklat",    hint: "Dessert manis favorit 🎂",             hadiah: 35 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/6/6d/Good_Food_Display_-_NCI_Visuals_Online.jpg",         jawaban: ["makanan", "buah", "food"],nama: "Buah-buahan",   hint: "Sehat dan penuh warna 🥗",             hadiah: 40 },
  ],
};

const KATEGORI_INFO = {
  bendera: { label: "🏳️ Tebak Bendera",  hint_time: 15, waktu: 30, hadiah: 75  },
  hewan:   { label: "🐾 Tebak Hewan",    hint_time: 10, waktu: 30, hadiah: 50  },
  makanan: { label: "🍔 Tebak Makanan",  hint_time: 10, waktu: 30, hadiah: 40  },
};

const activeSessions = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tebakgambar")
    .setDescription("🖼️ Tebak gambar! Siapa yang paling cepat jawab menang koin!")
    .addStringOption(o =>
      o.setName("kategori").setDescription("Pilih kategori")
        .addChoices(
          { name: "🏳️ Bendera Negara",  value: "bendera" },
          { name: "🐾 Hewan",            value: "hewan"   },
          { name: "🍔 Makanan",          value: "makanan" },
          { name: "🎲 Acak",             value: "random"  },
        )
    ),

  async execute(interaction) {
    if (activeSessions.has(interaction.channelId))
      return interaction.reply({ content: "❌ Sudah ada sesi tebak gambar di channel ini!", ephemeral: true });

    let kat = interaction.options.getString("kategori") || "random";
    if (kat === "random") {
      const keys = Object.keys(SOAL);
      kat = keys[Math.floor(Math.random() * keys.length)];
    }

    const pool = SOAL[kat];
    const soal = pool[Math.floor(Math.random() * pool.length)];
    const info = KATEGORI_INFO[kat];
    const hadiah = soal.hadiah || info.hadiah;

    activeSessions.set(interaction.channelId, true);

    await interaction.deferReply();

    let imgBuffer;
    try {
      imgBuffer = await downloadImage(soal.url);
    } catch (e) {
      activeSessions.delete(interaction.channelId);
      return interaction.editReply({ content: "❌ Gagal memuat gambar, coba lagi!" });
    }

    const ext        = soal.url.split(".").pop().split("?")[0].toLowerCase();
    const validExt   = ["jpg","jpeg","png","gif","webp"].includes(ext) ? ext : "jpg";
    const attachment = new AttachmentBuilder(imgBuffer, { name: `soal.${validExt}` });

    await interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle(info.label)
          .setDescription(`**Apa yang ada di gambar ini?**\n\nKetik jawabanmu langsung di chat!\n⏰ Waktu: **${info.waktu} detik** · 💰 Hadiah: **${hadiah} koin**`)
          .setImage(`attachment://soal.${validExt}`)
          .setFooter({ text: `Hint muncul dalam ${info.hint_time} detik...` }),
      ],
      files: [attachment],
    });

    const collector = interaction.channel.createMessageCollector({
      filter: m => !m.author.bot,
      time: info.waktu * 1000,
    });

    // Kirim hint setelah beberapa detik
    const hintTimer = setTimeout(async () => {
      try {
        await interaction.followUp({
          embeds: [
            new EmbedBuilder()
              .setColor(0xfee75c)
              .setDescription(`💡 **Hint:** ${soal.hint}`),
          ],
        });
      } catch {}
    }, info.hint_time * 1000);

    collector.on("collect", async (msg) => {
      const jawaban = msg.content.toLowerCase().trim();
      const benar = soal.jawaban.some(j => jawaban.includes(j.toLowerCase()));

      if (benar) {
        clearTimeout(hintTimer);
        collector.stop("benar");
        activeSessions.delete(interaction.channelId);
        addCoins(msg.author.id, hadiah);

        await msg.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x57f287)
              .setTitle("🎉 BENAR!")
              .setDescription(`**${msg.author.username}** menebak dengan tepat!\n\n🖼️ Jawabannya: **${soal.nama}**\n💰 **+${hadiah} koin** didapat!`),
          ],
        });
      }
    });

    collector.on("end", async (_, reason) => {
      clearTimeout(hintTimer);
      activeSessions.delete(interaction.channelId);

      if (reason !== "benar") {
        try {
          await interaction.followUp({
            embeds: [
              new EmbedBuilder()
                .setColor(0xed4245)
                .setTitle("⏰ Waktu Habis!")
                .setDescription(`Tidak ada yang menebak dengan benar!\n\n🖼️ Jawabannya adalah: **${soal.nama}**`),
            ],
          });
        } catch {}
      }
    });
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { addCoins } = require("../../utils/economy");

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
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Cat03.jpg/1200px-Cat03.jpg",           jawaban: ["kucing", "cat"],      nama: "Kucing",      hint: "Hewan peliharaan favorit 🐱", hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/YellowLabradorLooking_new.jpg/1200px-YellowLabradorLooking_new.jpg", jawaban: ["anjing", "dog", "labrador"], nama: "Anjing",  hint: "Sahabat setia manusia 🐶", hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Camponotus_flavomarginatus_ant.jpg/1200px-Camponotus_flavomarginatus_ant.jpg", jawaban: ["semut", "ant"], nama: "Semut", hint: "Hewan terkecil tapi terkuat 🐜", hadiah: 50 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Komodo_dragon_in_singapore_zoo.jpg/1200px-Komodo_dragon_in_singapore_zoo.jpg", jawaban: ["komodo", "biawak komodo"], nama: "Komodo", hint: "Hewan asli Indonesia 🦎", hadiah: 60 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Cute_dog.jpg/1280px-Cute_dog.jpg",     jawaban: ["anjing", "dog"],      nama: "Anjing",      hint: "Hewan jinak berkaki empat 🐕", hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Dog_Breeds.jpg/1200px-Dog_Breeds.jpg", jawaban: ["anjing", "dog"],      nama: "Anjing",      hint: "Hewan peliharaan 🐕", hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/Giant_Panda_in_Beijing_Zoo_1.jpg/1200px-Giant_Panda_in_Beijing_Zoo_1.jpg", jawaban: ["panda", "giant panda"], nama: "Panda", hint: "Hitam putih, lambang WWF 🐼", hadiah: 40 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Aslan_at_the_San_Diego_Zoo.jpg/1200px-Aslan_at_the_San_Diego_Zoo.jpg", jawaban: ["singa", "lion"],      nama: "Singa",       hint: "Raja hutan 🦁", hadiah: 40 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/Above_Gotham.jpg/800px-Above_Gotham.jpg", jawaban: ["harimau", "tiger"],  nama: "Harimau",    hint: "Kucing besar bergaris 🐯", hadiah: 50 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1c/Elephant_at_Corbett_wildlife_sanctuary.jpg/1200px-Elephant_at_Corbett_wildlife_sanctuary.jpg", jawaban: ["gajah", "elephant"], nama: "Gajah", hint: "Hewan darat terbesar 🐘", hadiah: 40 },
  ],
  makanan: [
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Spaghetti_bolognese_%28hozinja%29.jpg/1200px-Spaghetti_bolognese_%28hozinja%29.jpg", jawaban: ["spaghetti", "pasta", "spageti"], nama: "Spaghetti", hint: "Makanan Italia berkuah 🍝", hadiah: 40 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Eq_it-na_pizza-margherita_sep2005_sml.jpg/1200px-Eq_it-na_pizza-margherita_sep2005_sml.jpg", jawaban: ["pizza"],                   nama: "Pizza",      hint: "Bundar, ada kejunya 🍕", hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Chocolate_chip_cookies_-_kimberlykv.jpg/1200px-Chocolate_chip_cookies_-_kimberlykv.jpg", jawaban: ["cookies", "kue", "cookie"],  nama: "Cookies",    hint: "Cemilan manis renyah 🍪", hadiah: 30 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Good_Food_Display_-_NCI_Visuals_Online.jpg/1200px-Good_Food_Display_-_NCI_Visuals_Online.jpg", jawaban: ["makanan", "food", "buah"], nama: "Buah-buahan", hint: "Sehat dan berwarna-warni 🥗", hadiah: 40 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/Biryani_at_its_best.jpg/1200px-Biryani_at_its_best.jpg", jawaban: ["nasi", "biryani", "nasi biryani"],   nama: "Biryani",    hint: "Nasi bumbu asal Asia Selatan 🍛", hadiah: 50 },
    { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/PNG_transparency_demonstration_1.png/280px-PNG_transparency_demonstration_1.png", jawaban: ["sushi"],  nama: "Sushi",      hint: "Makanan Jepang, ada nasinya 🍣", hadiah: 40 },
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

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle(info.label)
          .setDescription(`**Apa yang ada di gambar ini?**\n\nKetik jawabanmu langsung di chat!\n⏰ Waktu: **${info.waktu} detik** · 💰 Hadiah: **${hadiah} koin**`)
          .setImage(soal.url)
          .setFooter({ text: `Hint muncul dalam ${info.hint_time} detik...` }),
      ],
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
              .setDescription(`**${msg.author.username}** menebak dengan tepat!\n\n🖼️ Jawabannya: **${soal.nama}**\n💰 **+${hadiah} koin** didapat!`)
              .setThumbnail(soal.url),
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
                .setDescription(`Tidak ada yang menebak dengan benar!\n\n🖼️ Jawabannya adalah: **${soal.nama}**`)
                .setImage(soal.url),
            ],
          });
        } catch {}
      }
    });
  },
};

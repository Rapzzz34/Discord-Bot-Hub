const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const SOAL = [
  { q: "Ibu kota Indonesia?", a: "jakarta", hint: "Kota metropolitan terbesar di Indonesia" },
  { q: "Berapa jumlah provinsi di Indonesia (2024)?", a: "38", hint: "Bertambah dari 34 setelah pemekaran Papua" },
  { q: "Lagu kebangsaan Indonesia?", a: "indonesia raya", hint: "Diciptakan W.R. Supratman" },
  { q: "Siapa presiden pertama Indonesia?", a: "soekarno", hint: "Diproklamasikan 17 Agustus 1945" },
  { q: "Planet terbesar di tata surya?", a: "jupiter", hint: "Bisa menampung 1300 bumi" },
  { q: "Apa nama mata uang Jepang?", a: "yen", hint: "Simbolnya ¥" },
  { q: "Berapa sisi segitiga?", a: "3", hint: "Bentuk paling sederhana dengan sudut" },
  { q: "Siapa pencipta telepon?", a: "alexander graham bell", hint: "Orang Skotlandia-Amerika" },
  { q: "Apa singkatan dari WiFi?", a: "wireless fidelity", hint: "Teknologi jaringan nirkabel" },
  { q: "Benua terluas di dunia?", a: "asia", hint: "Tempat Indonesia berada" },
  { q: "Berapa warna dalam pelangi?", a: "7", hint: "Merah, jingga, kuning, hijau, biru, nila, ungu" },
  { q: "Siapa yang menemukan bola lampu?", a: "thomas edison", hint: "Penemu asal Amerika" },
  { q: "Apa nama sungai terpanjang di dunia?", a: "nil", hint: "Mengalir di Afrika" },
  { q: "Berapa detik dalam 1 jam?", a: "3600", hint: "60 x 60" },
  { q: "Apa bahasa resmi Brazil?", a: "portugis", hint: "Bukan Spanyol!" },
  { q: "Siapa yang melukis Mona Lisa?", a: "leonardo da vinci", hint: "Pelukis Italia abad 15" },
  { q: "Berapa kaki yang dimiliki laba-laba?", a: "8", hint: "Lebih banyak dari serangga" },
  { q: "Apa warna langit saat malam cerah?", a: "hitam", hint: "Gelap tanpa sinar matahari" },
  { q: "Apa nama planet merah?", a: "mars", hint: "Planet ke-4 dari matahari" },
  { q: "Siapa penemu teori relativitas?", a: "einstein", hint: "E = mc²" },
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("trivia")
    .setDescription("🧠 Kuis trivia! Siapa yang paling cepat jawab?"),

  async execute(interaction) {
    if (activeGames.has(interaction.channelId))
      return interaction.reply({ content: "❌ Sudah ada trivia yang berjalan di channel ini!", ephemeral: true });

    const soal = SOAL[Math.floor(Math.random() * SOAL.length)];
    activeGames.set(interaction.channelId, soal);

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle("🧠 TRIVIA TIME!")
          .setDescription(`**${soal.q}**\n\n💡 Hint: _${soal.hint}_\n\n⏰ Ketik jawabanmu sekarang! Waktu **30 detik**!`)
          .setFooter({ text: "Ketik jawaban langsung di chat!" }),
      ],
    });

    const filter   = m => m.channelId === interaction.channelId;
    const collector = interaction.channel.createMessageCollector({ filter, time: 30_000 });

    collector.on("collect", async (msg) => {
      const jawaban = msg.content.toLowerCase().trim();
      const benar   = soal.a.toLowerCase().split("|").some(a => jawaban.includes(a.trim()));
      if (benar) {
        collector.stop("benar");
        activeGames.delete(interaction.channelId);

        const { addCoins } = require("../../utils/economy");
        addCoins(msg.author.id, 50);

        await msg.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x57f287)
              .setTitle("🎉 BENAR!")
              .setDescription(`**${msg.author.username}** menjawab dengan benar!\n\n✅ Jawaban: **${soal.a}**\n💰 +50 koin didapat!`)
          ],
        });
      }
    });

    collector.on("end", async (_, reason) => {
      if (reason !== "benar") {
        activeGames.delete(interaction.channelId);
        await interaction.followUp({
          embeds: [
            new EmbedBuilder()
              .setColor(0xed4245)
              .setTitle("⏰ Waktu Habis!")
              .setDescription(`Tidak ada yang menjawab dengan benar.\n\n✅ Jawaban: **${soal.a}**`)
          ],
        });
      }
    });
  },
};

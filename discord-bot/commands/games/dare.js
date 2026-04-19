const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const TRUTHS = [
  "Apa hal paling memalukan yang pernah kamu lakukan?",
  "Siapa yang paling kamu suka di server ini?",
  "Apa kebohongan terbesar yang pernah kamu ucapkan?",
  "Kalau harus pilih 1 orang di server ini buat jadi teman seumur hidup, siapa?",
  "Apa hal yang paling bikin kamu malu sampai sekarang?",
  "Pernah jatuh cinta sama teman sendiri? Siapa?",
  "Apa rahasia terbesar yang belum pernah kamu ceritain ke siapa-siapa?",
  "Kalau bisa hapus satu kenangan hidupmu, kenangan apa itu?",
  "Apa aplikasi yang paling banyak kamu buka tiap hari?",
  "Hal terbodoh apa yang pernah kamu lakuin karena naksir seseorang?",
  "Berapa nilai ujian terburukmu dan pelajaran apa?",
  "Pernah ghosting seseorang? Kenapa?",
  "Apa yang paling sering kamu beli tapi nyesel habis itu?",
  "Kalau boleh jujur, apa yang paling kamu tidak suka dari dirimu sendiri?",
  "Pernah pura-pura sakit biar gak masuk sekolah/kerja? Ceritain!",
];

const DARES = [
  "Ketik 'I love [nama member random di server ini]' di chat!",
  "Kirim foto ekspresi paling aneh yang bisa kamu buat!",
  "Tulis puisi 4 baris tentang orang di sebelah kamu (atau member random server)!",
  "Ganti username Discord kamu jadi nama binatang selama 10 menit!",
  "Kirim voice note nyanyi chorus lagu favorit kamu sekarang!",
  "Minta maaf ke satu orang yang pernah kamu ghosting (dm mereka sekarang)!",
  "Tulis status Discord kamu 'Aku suka makan kerikil' selama 5 menit!",
  "Ceritain mimpi paling aneh yang pernah kamu alami dalam 1 menit!",
  "Mention 3 orang di server ini dan kasih julukan lucu buat mereka!",
  "Tulis pesan yang isinya 100% emoji — minimal 20 emoji!",
  "Buat meme tentang dirimu sendiri dan kirim di sini!",
  "Ceritain film favoritmu dalam 3 kata doang!",
  "Kirim selfie sekarang juga ke channel ini!",
  "Tag seseorang dan bilang hal paling jujur yang kamu pikirin soal mereka!",
  "Tulis bio Discord kamu 'Aku bau' selama 5 menit lalu screenshot!",
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("dare")
    .setDescription("💬 Truth or Dare!")
    .addStringOption((opt) =>
      opt.setName("pilih")
        .setDescription("Mau truth atau dare?")
        .setRequired(true)
        .addChoices(
          { name: "🤔 Truth", value: "truth" },
          { name: "😈 Dare", value: "dare" },
          { name: "🎲 Random!", value: "random" }
        )
    )
    .addUserOption((opt) =>
      opt.setName("target")
        .setDescription("Tantang seseorang (opsional)")
        .setRequired(false)
    ),

  async execute(interaction) {
    let pilih = interaction.options.getString("pilih");
    const target = interaction.options.getUser("target");

    if (pilih === "random") pilih = Math.random() < 0.5 ? "truth" : "dare";

    const isTruth = pilih === "truth";
    const list = isTruth ? TRUTHS : DARES;
    const pertanyaan = list[Math.floor(Math.random() * list.length)];

    const siapa = target ? `<@${target.id}>` : `<@${interaction.user.id}>`;

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(isTruth ? 0x5865f2 : 0xed4245)
          .setTitle(isTruth ? "🤔 TRUTH!" : "😈 DARE!")
          .setDescription(`${siapa}\n\n**${pertanyaan}**`)
          .setFooter({ text: `Truth or Dare • ${interaction.guild.name}` })
          .setTimestamp(),
      ],
    });
  },
};

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const KATA5 = [
  "mahal","mudah","keras","lemah","gelap","terang","cepat","lambat","besar","kecil",
  "hitam","putih","merah","kuning","hijau","biru","ungu","coklat","jingga","abu",
  "bunga","pohon","daun","buah","benih","tanah","gunung","sungai","danau","laut",
  "hujan","angin","badai","salju","awan","kabut","petir","kilat","panas","dingin",
  "makan","minum","tidur","bangun","jalan","lari","renang","terbang","loncat","duduk",
  "buku","pensil","kertas","papan","meja","kursi","pintu","jendela","atap","lantai",
  "ayam","bebek","tikus","babi","sapi","kuda","kambing","domba","kerbau","rusa",
  "pizza","pasta","ramen","sushi","curry","burger","salad","ketan","bubur","opor",
];

const activeGames = new Map(); // channelId -> { kata, percobaan[] }
module.exports.activeGames = activeGames;

function colorRow(tebakan, jawaban) {
  return [...tebakan].map((h, i) => {
    if (h === jawaban[i])             return `🟩`;
    if (jawaban.includes(h))          return `🟨`;
    return `⬛`;
  }).join("") + `  **${tebakan.toUpperCase()}**`;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("wordle")
    .setDescription("🟩 Game Wordle! Tebak kata 5 huruf (6 percobaan)")
    .addStringOption(o => o.setName("tebak").setDescription("Masukkan kata 5 huruf (kosongkan untuk mulai)")),

  async execute(interaction) {
    const cid   = interaction.channelId;
    const input = interaction.options.getString("tebak")?.toLowerCase().trim();

    if (!input) {
      if (activeGames.has(cid))
        return interaction.reply({ content: "❌ Ada game Wordle aktif! Selesaikan dulu.", ephemeral: true });
      const kata = KATA5[Math.floor(Math.random() * KATA5.length)];
      activeGames.set(cid, { kata, percobaan: [], menang: false });
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0x5865f2).setTitle("🟩 WORDLE")
          .setDescription("Tebak kata **5 huruf** dalam **6 percobaan**!\n\n🟩 Huruf benar & posisi benar\n🟨 Huruf benar tapi posisi salah\n⬛ Huruf tidak ada\n\nGunakan `/wordle tebak:<kata5huruf>`")],
      });
    }

    const game = activeGames.get(cid);
    if (!game) return interaction.reply({ content: "❌ Belum ada game! Mulai dengan `/wordle`", ephemeral: true });
    if (input.length !== 5)
      return interaction.reply({ content: "❌ Kata harus tepat **5 huruf**!", ephemeral: true });
    if (!/^[a-z]+$/.test(input))
      return interaction.reply({ content: "❌ Huruf saja ya, tanpa angka/simbol!", ephemeral: true });
    if (game.percobaan.includes(input))
      return interaction.reply({ content: "❌ Kata ini udah pernah ditebak!", ephemeral: true });

    game.percobaan.push(input);
    const menang = input === game.kata;
    if (menang) game.menang = true;

    const rows  = game.percobaan.map(p => colorRow(p, game.kata)).join("\n");
    const selesai = menang || game.percobaan.length >= 6;

    if (selesai) activeGames.delete(cid);

    const embed = new EmbedBuilder().setColor(menang ? 0x57f287 : selesai ? 0xed4245 : 0x5865f2)
      .setTitle("🟩 WORDLE")
      .setDescription(rows + (selesai ? `\n\n${menang ? `🎉 **${interaction.user} menang dalam ${game.percobaan.length} percobaan!**` : `💀 Game over! Kata yang benar: **${game.kata.toUpperCase()}**`}` : `\n\n${6 - game.percobaan.length} percobaan tersisa`));

    await interaction.reply({ embeds: [embed] });
  },
};
